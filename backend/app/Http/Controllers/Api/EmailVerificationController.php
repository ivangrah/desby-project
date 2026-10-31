<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Rules\DeliverableEmail;
use App\Services\EmailChecker;
use App\Services\EmailOtp;
use Illuminate\Http\Request;

class EmailVerificationController extends Controller
{
    // Public : contrôle en direct d'une adresse pendant la saisie
    public function check(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'string', 'max:254']]);
        return response()->json(EmailChecker::check($data['email']));
    }

    public function verify(Request $request)
    {
        $data = $request->validate(['code' => ['required', 'digits:6']], ['code.digits' => 'Le code comporte 6 chiffres.']);
        $user = $request->user();
        if ($user->email_verified_at) {
            return response()->json(['message' => 'Email déjà vérifié.', 'user' => $user]);
        }

        $r = EmailOtp::verify($user, $data['code']);
        if (!$r['ok']) {
            return response()->json(['message' => $r['message'], 'errors' => ['code' => [$r['message']]]], 422);
        }

        return response()->json(['message' => 'Email vérifié. Bienvenue sur Desby !', 'user' => $user->fresh()->load('subscription')]);
    }

    public function resend(Request $request)
    {
        $user = $request->user();
        if ($user->email_verified_at) {
            return response()->json(['message' => 'Email déjà vérifié.']);
        }
        $r = EmailOtp::send($user);
        if (!$r['sent']) {
            return response()->json(['message' => $r['message'], 'retry_after' => $r['retry_after']], 429);
        }
        return response()->json(['message' => 'Un nouveau code a été envoyé.', 'retry_after' => $r['retry_after']]);
    }

    // Corriger une adresse saisie par erreur tant qu'elle n'est pas vérifiée
    public function change(Request $request)
    {
        $user = $request->user();
        abort_if($user->email_verified_at, 422, 'Votre email est déjà vérifié.');
        $data = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email,' . $user->id, new DeliverableEmail],
        ], ['email.unique' => 'Cette adresse email est déjà utilisée.']);

        $user->forceFill(['email' => strtolower($data['email'])])->save();
        $r = EmailOtp::send($user);

        return response()->json([
            'message' => $r['sent'] ? 'Adresse modifiée. Un code a été envoyé.' : ($r['message'] ?? 'Adresse modifiée.'),
            'retry_after' => $r['retry_after'], 'user' => $user,
        ]);
    }
}
