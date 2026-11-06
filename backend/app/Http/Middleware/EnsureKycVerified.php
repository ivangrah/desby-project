<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * BLOCAGE KYC : la messagerie et les réservations ne s'ouvrent
 * qu'après vérification d'identité approuvée par un admin.
 * L'administrateur est exempté (il ne passe jamais par le parcours KYC).
 */
class EnsureKycVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->role !== 'admin' && !$user->isKycVerified()) {
            return response()->json([
                'kyc_required' => true,
                'kyc_status' => $user->kyc_status ?? 'none',
                'message' => 'Vérification d\'identité requise : vérifiez votre identité pour discuter et réserver.',
            ], 403);
        }

        return $next($request);
    }
}
