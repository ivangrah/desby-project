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
            // Badge de fidélité calculé en une seule requête pour tous les clients de l'historique
            $done = Booking::where('artisan_id', $user->id)->where('status', 'terminee')
                ->groupBy('client_id')->selectRaw('client_id, count(*) as n')->pluck('n', 'client_id');
            $bookings->each(function ($b) use ($done) {
                $b->client_badge = Entitlements::can($b->client, 'badge');
                $b->client_loyalty_badge = \App\Services\Loyalty::badgeForCount((int) ($done[$b->client_id] ?? 0));
            });
        }

        return response()->json([
            'bookings' => $bookings
        ]);
    }

    // Fidélisation du client connecté : palier atteint, badge et remise en cours
    public function loyalty(Request $request)
    {
        $user = $request->user();
        abort_unless($user->role === 'client', 403, 'Réservé aux clients.');

        return response()->json(['loyalty' => \App\Services\Loyalty::summary($user)]);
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
        if ($artisan->isSuspended()) {
            return response()->json(['message' => 'Ce technicien n\'est plus disponible.'], 422);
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
            'entry_code' => ['nullable', 'string', 'size:6', 'regex:/^\d{6}$/'],
            'eta_minutes' => ['nullable', 'integer', 'min:1', 'max:240'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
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
            // Vérification du code communiqué par le client (protection enfant/localisation/visiteur)
            $codeError = \App\Http\Controllers\Api\EntryCodeController::verifyOrFail($booking, $request->input('entry_code'));
            if ($codeError) {
                return response()->json($codeError, 422);
            }
            $eta = $request->input('eta_minutes');
            $eta = is_numeric($eta) ? max(1, (int) $eta) : 15;
            $lat = $request->input('latitude');
            $lng = $request->input('longitude');
            $booking->update([
                'status' => 'en_cours',
                'started_at' => now(),
                'eta_minutes' => $eta,
                'artisan_latitude' => is_numeric($lat) ? $lat : null,
                'artisan_longitude' => is_numeric($lng) ? $lng : null,
                'tracking_active' => true,
            ]);

            // Notification « style VTC » : l'artisan est en route, ETA annoncée
            $client = $booking->client;
            Notifier::send($client, 'booking.tracking', 'Votre artisan est en route',
                $user->first_name . ' a démarré l\'intervention. Arrivée estimée dans ' . $eta . ' minutes.',
                $client?->role === 'client' ? '/dashboard/bookings' : '/dashboard/bookings');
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

    // Tracking « style VTC » : position de l'artisan et ETA vers le client
    public function tracking(Request $request, Booking $booking)
    {
        $user = $request->user();
        if ($user->role !== 'admin' && $booking->client_id !== $user->id && $booking->artisan_id !== $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $booking->load(['artisan:id,first_name,last_name,avatar', 'client:id,first_name,last_name']);

        return response()->json([
            'status' => $booking->status,
            'tracking_active' => (bool) $booking->tracking_active,
            'eta_minutes' => $booking->eta_minutes,
            'started_at' => $booking->started_at,
            'artisan' => [
                'id' => $booking->artisan_id,
                'first_name' => $booking->artisan?->first_name,
                'last_name' => $booking->artisan?->last_name,
                'avatar' => $booking->artisan?->avatar,
                'latitude' => $booking->artisan_latitude,
                'longitude' => $booking->artisan_longitude,
            ],
            'client' => [
                'id' => $booking->client_id,
                'first_name' => $booking->client?->first_name,
                'last_name' => $booking->client?->last_name,
                'latitude' => $booking->latitude,
                'longitude' => $booking->longitude,
                'location_shared_at' => $booking->location_shared_at?->toISOString(),
            ],
        ]);
    }

    // Le client partage sa position GPS avec le technicien (pour qu'il trouve le domicile)
    public function clientLocation(Request $request, Booking $booking)
    {
        $user = $request->user();

        if ($booking->client_id !== $user->id) {
            return response()->json(['message' => 'Seul le client de cette réservation peut partager sa position.'], 403);
        }

        $request->validate([
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
        ]);

        $booking->update([
            'latitude' => $request->input('latitude'),
            'longitude' => $request->input('longitude'),
            'location_shared_at' => now(),
        ]);

        // Notifier l'artisan que le client a partagé sa position
        $maps = 'https://www.google.com/maps?q=' . $request->input('latitude') . ',' . $request->input('longitude');
        Notifier::send($booking->artisan, 'booking.client_location', 'Position du client partagée',
            $user->first_name . ' a partagé sa position pour l\'intervention #' . $booking->id . " ({$request->input('latitude')}, {$request->input('longitude')}).\\nOuvrir dans Google Maps : " . $maps,
            '/artisan/dashboard/bookings');

        return response()->json([
            'message' => 'Votre position a été partagée avec le technicien.',
            'latitude' => $booking->latitude,
            'longitude' => $booking->longitude,
        ]);
    }
}
