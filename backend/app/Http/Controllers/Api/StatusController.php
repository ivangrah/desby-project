<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Setting;
use Illuminate\Http\Request;

class StatusController extends Controller
{
    // Public : état de la plateforme (utilisé par l'interface pour afficher la page de maintenance)
    public function show()
    {
        return response()->json(['maintenance' => Setting::maintenance()]);
    }

    // Bandeaux d'annonces actifs pour l'utilisateur connecté
    public function announcements(Request $request)
    {
        $user = $request->user();

        $items = Announcement::where('is_active', true)
            ->where('is_banner', true)
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->where(function ($q) use ($user) {
                $q->where('audience', 'all')
                  ->orWhere('audience', $user->role === 'artisan' ? 'artisans' : 'clients')
                  ->orWhere(fn ($u) => $u->where('audience', 'user')->where('user_id', $user->id));
            })
            ->latest()
            ->limit(3)
            ->get(['id', 'title', 'body', 'level', 'created_at']);

        return response()->json(['announcements' => $items]);
    }
}
