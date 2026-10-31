<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\User;
use Illuminate\Http\Request;
use Carbon\Carbon;
use App\Services\Notifier;
use App\Services\Entitlements;

class BookingController extends Controller
{
    // Lister les réservations
    public function index(Request $request)
    {
        $user = $request->user();
        $query = Booking::with(['client:id,first_name,last_name,avatar,city,role', 'client.subscription:id,user_id,plan,status,expires_at', 'artisan:id,first_name,last_name,avatar,city,role', 'artisan.artisanProfile', 'category', 'review']);

        if ($user->role === 'client') {
            $query->where('client_id', $user->id);
        } elseif ($user->role === 'artisan') {
            $query->where('artisan_id', $user->id);
        } else {
            // Admin voit tout
        }

        $bookings = $query->orderBy('scheduled_at', 'desc')->get();
        if ($user->role === 'artisan') {
            $bookings->each(fn ($b) => $b->client_badge = Entitlements::can($b->client, 'badge'));
        }

        return response()->json([
            'bookings' => $bookings
        ]);
    }

    // Créer une réservation
    public function store(Request $request)
    {
        $request->validate([
            'artisan_id' => ['required', 'exists:users,id'],
            'category_id' => ['required', 'exists:categories,id'],
            'description' => ['required', 'string', 'min:10'],
            'address' => ['required', 'string'],
            'latitude' => ['nullable', 'numeric'],
            'longitude' => ['nullable', 'numeric'],
            'scheduled_at' => ['required', 'date', 'after:now'],
            'estimated_price' => ['nullable', 'numeric', 'min:0'],
        ]);

        if ($request->user()->role !== 'client') {
            return response()->json(['message' => 'Seuls les clients peuvent réserver une intervention.'], 403);
        }

        if ($msg = Entitlements::blocked($request->user(), 'bookings_limit', 'bookings', 'demandes en cours')) {
            return response()->json(['message' => $msg, 'upgrade' => true], 422);
        }

        $artisan = User::findOrFail($request->artisan_id);
        if (!$artisan->isArtisan() || !$artisan->artisanProfile?->is_approved) {
            return response()->json(['message' => 'L\'utilisateur sélectionné n\'est pas un artisan.'], 422);
        }

        $when = Carbon::parse($request->scheduled_at);
        $profile = $artisan->artisanProfile;
        $slots = AvailabilityController::freeSlots($profile, $when->copy()->startOfDay());
        $free = collect($slots)->contains(fn ($s) => $s['available'] && $s['time'] <= $when->format('H:i')
            && Carbon::parse($when->format('Y-m-d') . ' ' . $s['time'])->addMinutes(AvailabilityController::SLOT_MINUTES)->gt($when));
        if (!$free) {
            return response()->json([
                'message' => "L'artisan n'est pas disponible à cette date et cette heure. Choisissez un créneau proposé.",
            ], 422);
        }

        $booking = Booking::create([
            'client_id' => $request->user()->id,
            'artisan_id' => $request->artisan_id,
            'category_id' => $request->category_id,
            'status' => 'en_attente',
            'description' => $request->description,
            'address' => $request->address,
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
            'scheduled_at' => Carbon::parse($request->scheduled_at),
            'estimated_price' => $request->estimated_price,
        ]);

        Notifier::send($artisan, 'booking.new', Entitlements::can($request->user(), 'badge') ? 'Nouvelle demande · Client Premium' : 'Nouvelle demande', $request->user()->first_name . ' souhaite réserver une intervention le ' . $when->translatedFormat('d/m à H:i') . '.', '/artisan/dashboard/bookings');

        return response()->json([
            'message' => 'Demande de réservation envoyée.',
            'booking' => $booking->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'category'])
        ], 201);
    }

    // Détail d'une réservation
    public function show(Booking $booking, Request $request)
    {
        $user = $request->user();

        // Sécurité
        if ($user->role !== 'admin' && $booking->client_id !== $user->id && $booking->artisan_id !== $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        return response()->json([
            'booking' => $booking->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'artisan.artisanProfile', 'category', 'review'])
        ]);
    }

    // Mettre à jour le statut d'une réservation
    public function updateStatus(Request $request, Booking $booking)
    {
        $user = $request->user();

        // Sécurité
        if ($user->role !== 'admin' && $booking->client_id !== $user->id && $booking->artisan_id !== $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $request->validate([
            'status' => ['required', 'in:confirmee,en_cours,terminee,annulee'],
            'cancellation_reason' => ['nullable', 'string', 'required_if:status,annulee'],
            'estimated_price' => ['nullable', 'numeric', 'min:0'],
        ]);

        $newStatus = $request->status;

        // Règles métier pour les transitions de statut
        if ($newStatus === 'confirmee') {
            if ($user->role !== 'artisan' || $booking->status !== 'en_attente') {
                return response()->json(['message' => 'Seul l\'artisan peut confirmer une demande en attente.'], 422);
            }
            $booking->update(array_filter([
                'status' => 'confirmee',
                'estimated_price' => $request->estimated_price, // l'artisan peut fixer le tarif en acceptant
            ], fn ($v) => $v !== null));
        } elseif ($newStatus === 'en_cours') {
            if ($user->role !== 'artisan' || $booking->status !== 'confirmee') {
                return response()->json(['message' => 'Seul l\'artisan peut démarrer une intervention confirmée.'], 422);
            }
            $booking->update([
                'status' => 'en_cours',
                'started_at' => now()
            ]);
        } elseif ($newStatus === 'terminee') {
            if ($user->role !== 'client' || !in_array($booking->status, ['confirmee', 'en_cours'])) {
                return response()->json(['message' => 'Seul le client peut marquer comme terminée une intervention confirmée ou en cours.'], 422);
            }
            $booking->update([
                'status' => 'terminee',
                'completed_at' => now(),
                'final_price' => $booking->estimated_price // le prix final est le prix convenu : jamais une valeur envoyée par le client
            ]);

            // Mettre à jour le nombre total d'interventions de l'artisan
            $booking->artisan->artisanProfile?->increment('total_bookings');
        } elseif ($newStatus === 'annulee') {
            // Un client ou un artisan peut annuler selon les cas
            if (in_array($booking->status, ['terminee', 'en_cours', 'annulee'])) {
                return response()->json(['message' => 'Impossible d\'annuler une intervention en cours ou terminée.'], 422);
            }
            $booking->update([
                'status' => 'annulee',
                'cancellation_reason' => $request->cancellation_reason
            ]);
        }

        // Prévenir l'autre partie
        $labels = ['confirmee' => 'confirmée', 'en_cours' => 'démarrée', 'terminee' => 'terminée', 'annulee' => 'annulée'];
        $other = $user->id === $booking->client_id ? $booking->artisan : $booking->client;
        Notifier::send($other, 'booking.status', 'Réservation ' . $labels[$newStatus], 'La réservation #' . $booking->id . ' a été ' . $labels[$newStatus] . ' par ' . $user->first_name . '.',
            $other->role === 'artisan' ? '/artisan/dashboard/bookings' : '/dashboard/bookings');

        return response()->json([
            'message' => 'Statut de réservation mis à jour.',
            'booking' => $booking->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'category'])
        ]);
    }
}
