<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\BookingEntryCode;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

// Code de démarrage d'intervention : envoyé au client, exigé par updateStatus('en_cours')
class EntryCodeController extends Controller
{
    public const TTL_MIN = 10;
    public const MAX_ATTEMPTS = 5;

    // Le technicien déclenche l'envoi du code (le client le reçoit par email + notification)
    public function requestCode(Request $request, Booking $booking)
    {
        $user = $request->user();

        if ($user->role !== 'artisan' || (int) $booking->artisan_id !== (int) $user->id) {
            return response()->json(['message' => 'Seul le technicien de cette réservation peut demander le code.'], 403);
        }
        if ($booking->status !== 'confirmee') {
            return response()->json(['message' => 'La réservation doit être confirmée pour démarrer.'], 422);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        BookingEntryCode::updateOrCreate(
            ['booking_id' => $booking->id],
            [
                'code_hash' => Hash::make($code),
                'plain_code' => $code,
                'sent_at' => now(),
                'expires_at' => now()->addMinutes(self::TTL_MIN),
                'attempts' => 0,
            ]
        );

        // Notification interne (fiable, même sans serveur email configuré)
        \App\Services\Notifier::send($booking->client, 'booking.entry_code', 'Code de démarrage',
            "Le technicien {$user->first_name} attend le code pour démarrer l'intervention #{$booking->id}. Communiquez-lui : {$code} (valable " . self::TTL_MIN . " min).",
            '/dashboard/bookings');

        // Email de secours (si le serveur SMTP est configuré)
        try {
            if (config('mail.default') !== 'log' && config('mail.default') !== 'array') {
                Mail::send('emails.entry_code', ['user' => $booking->client, 'code' => $code, 'minutes' => self::TTL_MIN, 'bookingId' => $booking->id],
                    fn ($m) => $m->to($booking->client->email)->subject("Code de démarrage — intervention #{$booking->id}"));
            }
        } catch (\Throwable $e) {
            Log::warning("Email du code de démarrage non envoyé (réservation {$booking->id}) : " . $e->getMessage());
        }

        return response()->json([
            'message' => 'Le code a été envoyé au client (email + notification).',
            'minutes' => self::TTL_MIN,
        ]);
    }

    // Le client consulte son code courant en clair (dashboard + notifications)
    public function current(Request $request, Booking $booking)
    {
        $user = $request->user();

        if ((int) $booking->client_id !== (int) $user?->id && $user?->role !== 'admin') {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $row = BookingEntryCode::where('booking_id', $booking->id)->first();

        if (!$row || $row->expires_at->isPast() || $row->plain_code === null) {
            return response()->json([
                'booking_id' => $booking->id,
                'code' => null,
                'expires_at' => null,
            ]);
        }

        return response()->json([
            'booking_id' => $booking->id,
            'code' => $row->plain_code,
            'expires_at' => $row->expires_at->toIso8601String(),
            'minutes_left' => max(0, (int) ceil(($row->expires_at->getTimestamp() - now()->getTimestamp()) / 60)),
        ]);
    }

    // Vérifie le code avant le démarrage (appelé par updateStatus). Renvoie null si OK, ou un tableau d'erreur JSON.
    public static function verifyOrFail(Booking $booking, ?string $code): ?array
    {
        $row = BookingEntryCode::where('booking_id', $booking->id)->first();
        if (!$row) {
            return ['message' => "Aucun code n'a été demandé. Générez-en un d'abord."];
        }
        if ($row->expires_at->isPast()) {
            return ['message' => 'Code expiré (10 minutes). Demandez-en un nouveau.'];
        }
        if ($row->attempts >= self::MAX_ATTEMPTS) {
            return ['message' => 'Trop de tentatives. Demandez un nouveau code.'];
        }
        if (!is_string($code) || !preg_match('/^\d{6}$/', $code)) {
            return ['message' => 'Le code doit comporter 6 chiffres.'];
        }
        if (!Hash::check($code, $row->code_hash)) {
            $row->increment('attempts');
            $resto = self::MAX_ATTEMPTS - $row->attempts;

            return ['message' => $resto > 0 ? "Code incorrect. Il vous reste {$resto} essai(s)." : 'Code incorrect. Demandez un nouveau code.'];
        }

        $row->delete(); // usage unique

        return null;
    }
}
