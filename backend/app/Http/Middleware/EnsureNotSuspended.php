<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureNotSuspended
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && $user->isSuspended()) {
            $user->tokens()->delete();
            return response()->json([
                'suspended' => true,
                'message' => 'Votre compte est suspendu.' . ($user->suspension_reason ? ' Motif : ' . $user->suspension_reason : ''),
            ], 403);
        }
        return $next($request);
    }
}
