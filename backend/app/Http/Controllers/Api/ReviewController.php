<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Models\Booking;
use App\Models\ArtisanProfile;
use Illuminate\Http\Request;
use App\Models\Contact;
use App\Services\Notifier;
use Illuminate\Support\Str;

class ReviewController extends Controller
{
    // Rédiger un avis après une intervention terminée
    public function store(Request $request)
    {
        $request->validate([
            'booking_id' => ['required', 'exists:bookings,id'],
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'punctuality_rating' => ['nullable', 'integer', 'min:1', 'max:5'],
            'quality_rating' => ['nullable', 'integer', 'min:1', 'max:5'],
            'value_rating' => ['nullable', 'integer', 'min:1', 'max:5'],
            'communication_rating' => ['nullable', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        $booking = Booking::findOrFail($request->booking_id);
        $user = $request->user();

        // Sécurité
        if ($booking->client_id !== $user->id) {
            return response()->json(['message' => 'Seul le client de la réservation peut rédiger un avis.'], 403);
        }

        if ($booking->artisan_id === $user->id) {
            return response()->json(['message' => 'Un artisan ne peut pas s\'évaluer lui-même.'], 403);
        }

        if ($booking->status !== 'terminee') {
            return response()->json(['message' => 'Vous ne pouvez évaluer qu\'une intervention terminée.'], 422);
        }

        // Vérifier si un avis existe déjà
        $existingReview = Review::where('booking_id', $booking->id)->first();
        if ($existingReview) {
            return response()->json(['message' => 'Vous avez déjà évalué cette intervention.'], 422);
        }

        $review = Review::create([
            'booking_id' => $booking->id,
            'client_id' => $user->id,
            'artisan_id' => $booking->artisan_id,
            'rating' => $request->rating,
            'punctuality_rating' => $request->punctuality_rating,
            'quality_rating' => $request->quality_rating,
            'value_rating' => $request->value_rating,
            'communication_rating' => $request->communication_rating,
            'comment' => $request->comment,
            'is_reported' => false,
            'is_visible' => true,
        ]);

        // Mettre à jour les stats de l'artisan
        $artisanProfile = ArtisanProfile::where('user_id', $booking->artisan_id)->first();
        if ($artisanProfile) {
            $totalReviews = Review::where('artisan_id', $booking->artisan_id)->count();
            $averageRating = Review::where('artisan_id', $booking->artisan_id)->avg('rating');

            $artisanProfile->forceFill([
                'total_reviews' => $totalReviews,
                'average_rating' => round($averageRating, 2)
            ])->save();
        }

        Notifier::send($booking->artisan, 'review.new', 'Nouvel avis', $user->first_name . ' vous a donné ' . $review->rating . '/5.', '/artisan/dashboard/reviews');

        // Marché conclu et noté : client et artisan deviennent contacts de confiance l'un pour l'autre
        $newContact = Contact::record($booking->client_id, $booking->artisan_id, $booking->id);
        if ($newContact) {
            Notifier::send($booking->artisan, 'contact.new', 'Nouveau contact', $user->first_name . ' ' . $user->last_name . ' fait maintenant partie de vos contacts.', '/artisan/dashboard/contacts');
        }

        return response()->json([
            'message' => 'Votre avis a été publié.',
            'new_contact' => $newContact,
            'artisan' => ['id' => $booking->artisan_id, 'first_name' => $booking->artisan->first_name, 'last_name' => $booking->artisan->last_name],
            'review' => $review
        ], 201);
    }

    // Répondre à un avis (Artisan uniquement)
    public function reply(Request $request, Review $review)
    {
        $user = $request->user();

        if ($review->artisan_id !== $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $request->validate([
            'artisan_reply' => ['required', 'string', 'max:1000'],
        ]);

        $review->update([
            'artisan_reply' => $request->artisan_reply
        ]);

        Notifier::send($review->client, 'review.reply', "L'artisan a répondu à votre avis", Str::limit($request->artisan_reply, 90), '/artisan/' . $review->artisan_id);

        return response()->json([
            'message' => 'Réponse publiée.',
            'review' => $review
        ]);
    }

    // Signaler un avis (par l'artisan concerné) pour modération
    public function report(Request $request, Review $review)
    {
        abort_unless($review->artisan_id === $request->user()->id, 403, 'Non autorisé.');

        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);
        $review->update(['is_reported' => true, 'report_reason' => $data['reason']]);

        return response()->json(['message' => "Avis signalé. L'équipe Desby va l'examiner."]);
    }
}
