<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArtisanProfile;
use Illuminate\Http\Request;

// « Ma carte Desby » : données structurées pour la carte numérique (nom, métiers, ID public, stats)
class ArtisanCardController extends Controller
{
    /** Formate le numéro ivoirien ou international en forme lisible pour la carte */
    private function formatPhone(?string $phone): string
    {
        if (!$phone) return '—';
        $digits = preg_replace('/\D+/', '', $phone);
        if (str_starts_with($digits, '225') && strlen($digits) === 13) {
            // +225 07 47 12 34 56
            return '+225 ' . preg_replace('/(\d{2})(?=\d)/', '$1 ', substr($digits, 3));
        }

        return $phone;
    }

    public function show(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'artisan') {
            return response()->json(['message' => 'Réservé aux techniciens.'], 403);
        }

        $plan = \App\Services\Entitlements::plan($user);
        $canCard = $plan ? (bool) $plan->desby_card : false;

        // La carte Desby est réservée aux plans payants (Pro / Premium pour l'artisan)
        if (!$canCard) {
            return response()->json([
                'message' => 'Votre offre ne permet pas encore la carte Desby. Passez en Pro ou Premium pour y accéder.',
                'can_view' => false,
                'upgrade_url' => '/artisan/dashboard/subscription',
            ], 403);
        }

        $profile = $user->artisanProfile()->with(['categories:id,name,slug'])->first();
        if (!$profile) {
            return response()->json(['message' => 'Profil artisan introuvable.'], 404);
        }

        return response()->json([
            'public_id' => $profile->public_id,
            'full_name' => trim($user->first_name . ' ' . $user->last_name),
            'first_name' => $user->first_name,
            'last_name' => $user->last_name,
            'initials' => mb_strtoupper(mb_substr($user->first_name, 0, 1) . mb_substr($user->last_name, 0, 1)),
            'role' => 'Technicien certifié',
            'categories' => $profile->categories->map(fn ($c) => $c->name)->values(),
            // Le titre de la carte = métier principal (1er), ou « Artisan » si aucun métier saisi
            'profession_line' => $profile->categories->first()?->name ?? 'Technicien',
            'phone' => $this->formatPhone($user->phone),
            'city' => $user->city ?: 'Abidjan',
            'avatar' => $user->avatar,
            'kyc_status' => $user->kyc_status ?? 'none',
            'kyc_approved' => $user->kyc_status === 'approved',
            'average_rating' => (float) ($profile->average_rating ?? 0),
            'total_bookings' => (int) ($profile->total_bookings ?? 0),
            'guarantee' => (bool) $profile->guarantee,
            'profile_url' => '/artisans/' . $user->id,
        ]);
    }
}
