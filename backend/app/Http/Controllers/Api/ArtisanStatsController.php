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

    // Santé business de l'artisan : score sur 100 + checklist actionnable
    public function health(Request $request)
    {
        $user = $request->user();
        $profile = $user->artisanProfile;
        abort_unless($profile, 403, 'Profil artisan introuvable.');

        $portfolioCount = $profile->portfolios()->count();
        $availabilityCount = $profile->availabilities()->where('is_available', true)->count();
        $completedMonth = Booking::where('artisan_id', $user->id)
            ->where('status', 'terminee')
            ->whereBetween('completed_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->count();
        $revenueMonth = (int) Booking::where('artisan_id', $user->id)
            ->where('status', 'terminee')
            ->whereBetween('completed_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->sum('final_price');

        $checks = [
            ['key' => 'bio',         'ok' => is_string($profile->bio) && mb_strlen(trim($profile->bio)) >= 30, 'label' => 'Bio complétée (30+ caractères)', 'weight' => 10, 'tab' => 'profile'],
            ['key' => 'avatar',      'ok' => (bool) $user->avatar,                                             'label' => 'Photo de profil',               'weight' => 10, 'tab' => 'profile'],
            ['key' => 'portfolio3',  'ok' => $portfolioCount >= 3,                                             'label' => '3 réalisations au portfolio',    'weight' => 15, 'tab' => 'portfolio'],
            ['key' => 'portfolio1',  'ok' => $portfolioCount >= 1,                                             'label' => 'Au moins 1 réalisation',         'weight' => 5,  'tab' => 'portfolio'],
            ['key' => 'categories',  'ok' => $profile->categories()->count() >= 1,                             'label' => 'Au moins un métier',            'weight' => 10, 'tab' => 'profile'],
            ['key' => 'zones',       'ok' => count($profile->intervention_zones ?? []) >= 1,                   'label' => 'Zone d\'intervention définie', 'weight' => 10, 'tab' => 'profile'],
            ['key' => 'kyc',         'ok' => $user->kyc_status === 'approved',                                 'label' => 'Identité vérifiée (KYC)',       'weight' => 20, 'tab' => 'profile'],
            ['key' => 'availability','ok' => $availabilityCount >= 1,                                          'label' => 'Disponibilités renseignées',   'weight' => 10, 'tab' => 'availability'],
            ['key' => 'boutique',    'ok' => (bool) ($profile->boosted_until?->isFuture()),                    'label' => 'Boost actif dans la recherche', 'weight' => 5,  'tab' => 'subscription'],
            ['key' => 'rating',      'ok' => (float) ($profile->average_rating ?? 0) >= 4.0,                   'label' => 'Note moyenne ≥ 4/5',            'weight' => 15, 'tab' => 'reviews'],
        ];

        $score = 0;
        foreach ($checks as $c) {
            if ($c['ok']) {
                $score += $c['weight'];
            }
        }

        $suggestions = array_slice(array_values(array_filter($checks, fn ($c) => !$c['ok'])), 0, 3);

        return response()->json([
            'score' => $score,
            'checks' => $checks,
            'suggestions' => array_map(fn ($c) => $c['label'], $suggestions),
            'month' => ['completed' => $completedMonth, 'revenue' => $revenueMonth],
        ]);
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
