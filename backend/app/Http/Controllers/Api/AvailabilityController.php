<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArtisanProfile;
use App\Models\Booking;
use Carbon\Carbon;
use Illuminate\Http\Request;

// Planning hebdomadaire de l'artisan + créneaux libres pour les clients
class AvailabilityController extends Controller
{
    public const SLOT_MINUTES = 120;

    public function mine(Request $request)
    {
        $profile = $request->user()->artisanProfile;
        abort_unless($profile, 403, 'Profil artisan introuvable.');

        return response()->json(['availabilities' => $profile->availabilities()->orderBy('day_of_week')->get()]);
    }

    public function sync(Request $request)
    {
        $profile = $request->user()->artisanProfile;
        abort_unless($profile, 403, 'Profil artisan introuvable.');

        $data = $request->validate([
            'days' => ['required', 'array', 'max:7'],
            'days.*.day_of_week' => ['required', 'integer', 'between:0,6', 'distinct'],
            'days.*.is_available' => ['required', 'boolean'],
            'days.*.start_time' => ['required', 'date_format:H:i'],
            'days.*.end_time' => ['required', 'date_format:H:i', 'after:days.*.start_time'],
        ], [
            'days.*.end_time.after' => "L'heure de fin doit être après l'heure de début.",
        ]);

        $profile->availabilities()->delete();
        foreach ($data['days'] as $d) {
            $profile->availabilities()->create($d);
        }

        return response()->json([
            'message' => 'Disponibilités enregistrées.',
            'availabilities' => $profile->availabilities()->orderBy('day_of_week')->get(),
        ]);
    }

    // Créneaux libres d'un artisan pour une date donnée (public)
    public function slots(Request $request, $userId)
    {
        $request->validate(['date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today']]);

        $profile = ArtisanProfile::where('user_id', $userId)->where('is_approved', true)->firstOrFail();
        return response()->json([
            'date' => $request->date,
            'slots' => self::freeSlots($profile, Carbon::parse($request->date)),
            'has_schedule' => $profile->availabilities()->exists(),
        ]);
    }

    public static function freeSlots(ArtisanProfile $profile, Carbon $day): array
    {
        $row = $profile->availabilities()->where('day_of_week', $day->dayOfWeek)->where('is_available', true)->first();
        // Sans planning renseigné, l'artisan est joignable sur une journée standard
        if (!$profile->availabilities()->exists()) {
            $start = $day->copy()->setTime(8, 0);
            $end = $day->copy()->setTime(18, 0);
        } elseif ($row) {
            $start = $day->copy()->setTimeFromTimeString($row->start_time);
            $end = $day->copy()->setTimeFromTimeString($row->end_time);
        } else {
            return [];
        }

        $busy = Booking::where('artisan_id', $profile->user_id)
            ->whereIn('status', ['en_attente', 'confirmee', 'en_cours'])
            ->whereBetween('scheduled_at', [$day->copy()->startOfDay(), $day->copy()->endOfDay()])
            ->pluck('scheduled_at');

        $slots = [];
        for ($t = $start->copy(); $t->copy()->addMinutes(self::SLOT_MINUTES)->lte($end); $t->addMinutes(self::SLOT_MINUTES)) {
            if ($t->isPast()) {
                continue;
            }
            $taken = $busy->contains(fn ($b) => $b->between($t, $t->copy()->addMinutes(self::SLOT_MINUTES)->subSecond()));
            $slots[] = ['time' => $t->format('H:i'), 'available' => !$taken];
        }

        return $slots;
    }
}
