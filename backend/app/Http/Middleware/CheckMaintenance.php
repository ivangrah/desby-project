<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Arrêt d'urgence : quand le mode maintenance est actif, seuls les administrateurs peuvent utiliser l'API
class CheckMaintenance
{
    private array $allowed = ['api/status', 'api/auth/login', 'api/payments/webhook'];

    public function handle(Request $request, Closure $next): Response
    {
        $m = Setting::maintenance();
        if (!$m['enabled'] || $request->is($this->allowed)) {
            return $next($request);
        }

        $user = auth('sanctum')->user();
        if ($user && $user->role === 'admin') {
            return $next($request);
        }

        return response()->json([
            'maintenance' => true,
            'message' => $m['message'] ?: 'Service momentanément indisponible.',
            'eta' => $m['eta'],
        ], 503, ['Retry-After' => 300]);
    }
}
