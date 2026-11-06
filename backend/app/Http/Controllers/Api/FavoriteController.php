<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Entitlements;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request)
    {
        $favorites = $request->user()->favoriteArtisans()
            ->with(['artisanProfile.categories', 'subscription'])
            ->get()
            ->each->makeHidden(['email', 'phone', 'email_verified_at', 'is_verified', 'suspended_at', 'suspension_reason']);

        return response()->json(['favorites' => $favorites]);
    }

    public function ids(Request $request)
    {
        return response()->json(['ids' => $request->user()->favoriteArtisans()->pluck('users.id')]);
    }

    public function toggle(Request $request, $artisanId)
    {
        abort_unless($request->user()->role === 'client', 403, 'Réservé aux clients.');
        $artisan = User::where('id', $artisanId)->where('role', 'artisan')->firstOrFail();

        $user = $request->user();
        $already = $user->favoriteArtisans()->where('users.id', $artisan->id)->exists();
        if (!$already && ($msg = Entitlements::blocked($user, 'favorites_limit', 'favorites', 'favoris'))) {
            return response()->json(['message' => $msg, 'upgrade' => true], 422);
        }
        // Ajouter en favori impossible si le technicien est suspendu (retrait autorisé)
        if (!$already && $artisan->isSuspended()) {
            return response()->json(['message' => 'Ce technicien est suspendu.'], 422);
        }

        $result = $user->favoriteArtisans()->toggle($artisan->id);
        $isFavorite = count($result['attached']) > 0;

        return response()->json([
            'is_favorite' => $isFavorite,
            'message' => $isFavorite ? 'Ajouté à vos favoris.' : 'Retiré de vos favoris.',
        ]);
    }
}
