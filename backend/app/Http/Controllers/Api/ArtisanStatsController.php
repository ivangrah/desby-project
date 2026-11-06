<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Review;
use App\Services\Entitlements;
use Illuminate\Http\Request;

// Tableau de bord artisan : chiffres de base pour tous, détail mensuel pour le plan Pro
class ArtisanStatsController extends Controller
{
    public function show(Request $request)
    {
        $user = $request->user();
        $profile = $user->artisanProfile;
        abort_unless($profile, 403, 'Profil artisan introuvable.');

        $bookings = Booking::where('artisan_id', $user->id);
        $total = (clone $bookings)->count();
        $done = (clone $bookings)->where('status', 'terminee')->count();
        $accepted = (clone $bookings)->whereIn('status', ['confirmee', 'en_cours', 'terminee'])->count();
        $refused = (clone $bookings)->where('status', 'annulee')->count();

        $sub = Entitlements::subscription($user);
        $plan = Entitlements::plan($user);
        $isPro = Entitlements::can($user, 'analytics');

        $payload = [
            'is_pro' => $isPro,
            'summary' => [
                'views' => $profile->views_count,
                'requests' => $total,
                'completed' => $done,
                'acceptance_rate' => ($accepted + $refused) > 0 ? round($accepted / ($accepted + $refused) * 100) : null,
                'rating' => $profile->average_rating,
                'reviews' => $profile->total_reviews,
            ],
            'boost' => [
                'active_until' => $profile->boosted_until?->isFuture() ? $profile->boosted_until : null,
                'total' => (int) ($plan->boosts_count ?? 0),
                'used' => (int) ($sub->boosts_used ?? 0),
            ],
        ];

        if ($isPro) {
            $since = now()->subMonths(5)->startOfMonth();
            $rows = Booking::where('artisan_id', $user->id)->where('created_at', '>=', $since)->get(['status', 'created_at', 'final_price', 'completed_at']);

            $months = [];
            for ($i = 5; $i >= 0; $i--) {
                $m = now()->subMonths($i);
                $key = $m->format('Y-m');
                $inMonth = $rows->filter(fn ($b) => $b->created_at->format('Y-m') === $key);
                $months[] = [
                    'label' => $m->translatedFormat('M'),
                    'requests' => $inMonth->count(),
                    'completed' => $inMonth->where('status', 'terminee')->count(),
                    'revenue' => (float) $inMonth->where('status', 'terminee')->sum('final_price'),
                ];
            }
            $payload['monthly'] = $months;
            $payload['revenue_total'] = (float) Booking::where('artisan_id', $user->id)->where('status', 'terminee')->sum('final_price');
        }

        return response()->json($payload);
    }

    public function reviews(Request $request)
    {
        // Colonnes limitées : l'artisan ne doit pas recevoir email/téléphone/statut KYC des clients
        $reviews = Review::where('artisan_id', $request->user()->id)->with(['client:id,first_name,last_name,avatar', 'booking.category'])->latest()->get();
        return response()->json(['reviews' => $reviews]);
    }

    // Booster : remonte le profil en tête de recherche pendant 24 h (selon le quota du plan)
    public function boost(Request $request)
    {
        $user = $request->user();
        $sub = Entitlements::subscription($user);
        $profile = $user->artisanProfile;
        $total = (int) (Entitlements::plan($user)->boosts_count ?? 0);

        if ($total <= 0) {
            return response()->json(['message' => "Votre formule n'inclut pas de boost. Passez à Premium ou Pro."], 403);
        }
        if (!$sub || $sub->boosts_used >= $total) {
            return response()->json(['message' => 'Vous avez utilisé tous vos boosts de ce mois.'], 422);
        }
        if ($profile->boosted_until?->isFuture()) {
            return response()->json(['message' => 'Un boost est déjà actif.'], 422);
        }

        $profile->forceFill(['boosted_until' => now()->addDay()])->save();
        $sub->increment('boosts_used');

        return response()->json(['message' => 'Boost activé pendant 24 heures.', 'boosted_until' => $profile->boosted_until]);
    }
}
