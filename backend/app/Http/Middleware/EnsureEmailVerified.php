<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Tant que l'email n'est pas vérifié, seules les routes /auth/* (dont la vérification elle-même) sont accessibles
class EnsureEmailVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && $user->role !== 'admin' && !$user->email_verified_at && !$request->is('api/auth/*')) {
            return response()->json(['unverified' => true, 'message' => 'Vérifiez votre adresse email pour continuer.'], 403);
        }
        return $next($request);
    }
}
