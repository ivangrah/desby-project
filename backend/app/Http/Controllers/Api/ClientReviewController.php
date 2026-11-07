<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\ClientReview;
use App\Models\User;
use Illuminate\Http\Request;

// Évaluation du client par le technicien, et agrégats pour le suivi plateforme.
class ClientReviewController extends Controller
{
    // Le technicien note le client après une intervention terminée (une seule fois par réservation)
    public function store(Request $request, Booking $booking)
    {
        $user = $request->user();

        if ($user->role !== 'artisan' || (int) $booking->artisan_id !== (int) $user->id) {
            return response()->json(['message' => 'Seul le technicien de cette réservation peut évaluer le client.'], 403);
        }
        if ($booking->status !== 'terminee') {
            return response()->json(['message' => "L'intervention doit être terminée."], 422);
        }

        $data = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        $review = ClientReview::updateOrCreate(
            ['booking_id' => $booking->id],
            ['reviewer_id' => $user->id, 'reviewed_id' => $booking->client_id, 'rating' => $data['rating'], 'comment' => $data['comment'] ?? null]
        );

        return response()->json(['message' => 'Client évalué.', 'review' => $review], 201);
    }

    // La note de fiabilité d'un client vue par un technicien partageant une réservation (ou par la plateforme)
    public function reliability(Request $request, User $user)
    {
        $viewer = $request->user();
        if ($viewer->role === 'artisan') {
            $shares = Booking::where('artisan_id', $viewer->id)->where('client_id', $user->id)->exists();
            if (!$shares) {
                return response()->json(['message' => 'Non autorisé.'], 403);
            }
        } elseif ($viewer->role !== 'admin') {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $agg = ClientReview::where('reviewed_id', $user->id)->selectRaw('COUNT(*) as total, AVG(rating) as average')->first();

        return response()->json([
            'reviews' => ClientReview::where('reviewed_id', $user->id)->latest()->limit(5)->get(),
            'total' => (int) ($agg->total ?? 0),
            'average' => $agg->average ? round((float) $agg->average, 1) : null,
        ]);
    }
}
