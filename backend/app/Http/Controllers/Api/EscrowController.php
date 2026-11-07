<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\PaymentTransaction;
use Illuminate\Http\Request;

class EscrowController extends Controller
{
    // Libération des fonds : le client a validé la fin des travaux (booking.escrow_status = held)
    // → l'artisan est payé via l'orchestrateur. La plateforme agit comme mandataire.
    public function release(Request $request, Booking $booking)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isClientOwner = $user->role === 'client' && (int) $booking->client_id === (int) $user->id;

        if (!$isAdmin && !$isClientOwner) {
            return response()->json(['message' => 'Seul le client peut valider la libération des fonds.'], 403);
        }

        if ($booking->escrow_status !== 'held') {
            return response()->json(['message' => 'Aucun fonds bloqué pour cette réservation.'], 422);
        }

        // Le client doit avoir réglé la totalité (acompte + solde) avant libération
        $expected = (int) ($booking->final_price ?? $booking->estimated_price ?? 0);
        $paid = (int) \App\Models\PaymentTransaction::where('booking_id', $booking->id)->whereIn('status', ['completed', 'released'])->sum('amount');
        if ($expected > 0 && $paid < $expected) {
            $missing = $expected - $paid;
            return response()->json(['message' => "Il reste {$missing} FCFA à régler avant la libération des fonds."], 422);
        }

        $booking->update(['escrow_status' => 'released', 'released_at' => now()]);
        \App\Services\Audit::log('escrow.release', 'booking', $booking->id, ['actor' => $isAdmin ? 'admin' : 'client', 'amount' => $booking->final_price ?? $booking->estimated_price]);

        // Le paiement (transaction) passé par l'orchestrateur passe en « libéré » pour l'artisan
        PaymentTransaction::where('booking_id', $booking->id)->where('status', 'completed')->update(['status' => 'released']);

        \App\Services\Notifier::send($booking->artisan, 'booking.escrow', 'Paiement libéré',
            'Le client a validé l\'intervention #' . $booking->id . '. Votre paiement est libéré.',
            '/artisan/dashboard/bookings');

        return response()->json([
            'message' => 'Fonds libérés vers l\'artisan.',
            'booking' => $booking->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'category']),
        ]);
    }

    // Litige : le client signale un défaut → fonds bloqués pour médiation plateforme
    public function dispute(Request $request, Booking $booking)
    {
        $user = $request->user();
        $isAdmin = $user->role === 'admin';
        $isClientOwner = $user->role === 'client' && (int) $booking->client_id === (int) $user->id;

        if (!$isAdmin && !$isClientOwner) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        if ($booking->escrow_status !== 'held') {
            return response()->json(['message' => 'Les fonds doivent être bloqués pour ouvrir un litige.'], 422);
        }

        // Garantie valable 30 jours après la fin de l'intervention
        if ($booking->completed_at && $booking->completed_at->lt(now()->subDays(30))) {
            return response()->json(['message' => 'Le délai de garantie de 30 jours est dépassé.'], 422);
        }

        $booking->update(['escrow_status' => 'disputed', 'guarantee_claimed' => true]);
        \App\Services\Audit::log('escrow.dispute', 'booking', $booking->id, ['actor' => $isAdmin ? 'admin' : 'client']);

        \App\Services\Notifier::send($booking->artisan, 'booking.guarantee', 'Litige ouvert — garantie Satisfait ou Refait',
            'Le client a signalé un défaut sur la réservation #' . $booking->id . '. Les fonds restent bloqués pendant la médiation de la plateforme.',
            '/artisan/dashboard/bookings');

        return response()->json([
            'message' => 'Litige ouvert : la plateforme prend en charge la médiation.',
            'booking' => $booking->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'category']),
        ]);
    }

    // Résolution d'un litige par la plateforme : remboursement ou reprise à ses frais
    public function resolve(Request $request, Booking $booking)
    {
        $user = $request->user();
        if ($user->role !== 'admin') {
            return response()->json(['message' => 'Réservé à la plateforme.'], 403);
        }

        $data = $request->validate([
            'action' => ['required', 'in:refund,reprise'],
            'new_artisan_id' => ['nullable', 'exists:users,id', 'required_if:action,reprise'],
        ]);

        if ($booking->escrow_status !== 'disputed') {
            return response()->json(['message' => 'Aucun litige ouvert sur cette réservation.'], 422);
        }

        if ($data['action'] === 'refund') {
            $booking->update(['escrow_status' => 'refunded', 'guarantee_claimed' => true]);
            \App\Services\Audit::log('escrow.resolve', 'booking', $booking->id, ['action' => 'refund']);
            \App\Models\PaymentTransaction::where('booking_id', $booking->id)->where('status', 'completed')->update(['status' => 'refunded']);

            \App\Services\Notifier::send($booking->client, 'booking.guarantee', 'Remboursement effectué',
                'Votre réservation #' . $booking->id . ' a été remboursée au titre de la garantie Satisfait ou Refait.',
                '/dashboard/bookings');
            \App\Services\Notifier::send($booking->artisan, 'booking.guarantee', 'Litige résolu — remboursement',
                'La réservation #' . $booking->id . ' a été remboursée au client au titre de la garantie.',
                '/artisan/dashboard/bookings');

            return response()->json([
                'message' => 'Remboursement effectué au titre de la garantie.',
                'booking' => $booking->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'category']),
            ]);
        }

        \App\Services\Audit::log('escrow.resolve', 'booking', $booking->id, ['action' => 'reprise', 'new_artisan_id' => $data['new_artisan_id'] ?? null]);
        // Reprise : la plateforme envoie un autre professionnel à ses frais
        $newArtisan = \App\Models\User::findOrFail($data['new_artisan_id']);
        if (!$newArtisan->isArtisan() || !$newArtisan->artisanProfile?->is_approved) {
            return response()->json(['message' => 'Le technicien sélectionné n\'est pas disponible.'], 422);
        }

        $reprise = \App\Models\Booking::create([
            'client_id' => $booking->client_id,
            'artisan_id' => $newArtisan->id,
            'category_id' => $booking->category_id,
            'status' => 'en_attente',
            'description' => 'Reprise garantie — ' . $booking->description,
            'address' => $booking->address,
            'latitude' => $booking->latitude,
            'longitude' => $booking->longitude,
            'scheduled_at' => now()->addDays(1),
            'estimated_price' => $booking->final_price ?? $booking->estimated_price,
            'parent_booking_id' => $booking->id,
        ]);

        $booking->update([
            'escrow_status' => 'reprise',
            'guarantee_claimed' => true,
        ]);

        \App\Services\Notifier::send($booking->client, 'booking.guarantee', 'Reprise planifiée',
            'Un nouveau technicien prend en charge la reprise de votre intervention #' . $booking->id . ' sous garantie.',
            '/dashboard/bookings');
        \App\Services\Notifier::send($newArtisan, 'booking.new', 'Nouvelle mission — reprise garantie',
            'Mission de reprise (garantie Satisfait ou Refait) pour le client ' . $booking->client->first_name . '.',
            '/artisan/dashboard/bookings');

        return response()->json([
            'message' => 'Reprise planifiée avec un nouveau technicien.',
            'booking' => $booking->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'category']),
            'reprise_booking' => $reprise->load(['client:id,first_name,last_name,avatar,city,role', 'artisan:id,first_name,last_name,avatar,city,role', 'category']),
        ]);
    }
}
