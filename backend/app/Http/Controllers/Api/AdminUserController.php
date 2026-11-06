<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArtisanProfile;
use App\Models\Booking;
use App\Models\Plan;
use App\Models\Review;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Audit;
use App\Services\Notifier;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

// Gestion complète des comptes par l'administrateur : créer, modifier, suspendre, réinitialiser le mot de passe, supprimer
class AdminUserController extends Controller
{
    public function show(User $user)
    {
        $user->load(['artisanProfile.categories', 'subscription']);

        return response()->json([
            'user' => $user,
            'stats' => [
                'bookings_as_client' => Booking::where('client_id', $user->id)->count(),
                'bookings_as_artisan' => Booking::where('artisan_id', $user->id)->count(),
                'reviews_received' => Review::where('artisan_id', $user->id)->count(),
                'reviews_written' => Review::where('client_id', $user->id)->count(),
                'last_login' => optional($user->tokens()->latest('last_used_at')->first())->last_used_at,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'regex:/^(\+225[0-9]{10}|\+(?!225)[1-9][0-9]{7,14})$/', 'unique:users,phone'],
            'role' => ['required', 'in:client,artisan,admin'],
            'city' => ['nullable', 'string', 'max:255'],
            'password' => ['nullable', Password::min(8)],
            'category_ids' => ['nullable', 'array'],
            'category_ids.*' => ['exists:categories,id'],
        ], [
            'phone.regex' => 'Numéro invalide pour le pays choisi.',
            'email.unique' => 'Cette adresse email est déjà utilisée.',
            'phone.unique' => 'Ce numéro est déjà utilisé.',
        ]);

        $plain = $data['password'] ?? Str::password(12, true, true, true, false);

        $user = User::forceCreate([
            'first_name' => $data['first_name'],
            'last_name' => $data['last_name'],
            'email' => $data['email'],
            'phone' => $data['phone'],
            'role' => $data['role'],
            'city' => $data['city'] ?? null,
            'password' => $plain,
            'is_verified' => true,
            'email_verified_at' => now(),
        ]);

        if ($user->role === 'artisan') {
            $profile = ArtisanProfile::forceCreate([
                'user_id' => $user->id, 'is_approved' => true, 'verification_status' => 'verified', 'approved_at' => now(),
                'pricing' => ['min' => 0, 'max' => 0, 'type' => 'intervention'], 'intervention_zones' => [],
            ]);
            if (!empty($data['category_ids'])) {
                $profile->categories()->attach($data['category_ids']);
            }
            $free = Plan::where('code', 'free')->first();
            Subscription::create([
                'user_id' => $user->id, 'plan' => 'free', 'status' => 'active', 'started_at' => now(),
                'expires_at' => now()->addYears(10), 'features' => $free ? $free->features() : ['badge' => false, 'portfolio_limit' => 3],
            ]);
        }

        Audit::log('user.create', 'user', $user->id, ['role' => $user->role, 'email' => $user->email]);
        $this->mailCredentials($user, $plain, 'Votre compte Desby a été créé');

        return response()->json([
            'message' => 'Compte créé.',
            'user' => $user->load('artisanProfile'),
            'temporary_password' => empty($data['password']) ? $plain : null,
        ], 201);
    }

    public function update(Request $request, User $user)
    {
        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email,' . $user->id],
            'phone' => ['required', 'string', 'regex:/^(\+225[0-9]{10}|\+(?!225)[1-9][0-9]{7,14})$/', 'unique:users,phone,' . $user->id],
            'city' => ['nullable', 'string', 'max:255'],
        ]);

        $user->update($data);
        Audit::log('user.update', 'user', $user->id);

        return response()->json(['message' => 'Compte mis à jour.', 'user' => $user->fresh()]);
    }

    public function suspend(Request $request, User $user)
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);
        $this->guardSelfAndAdmins($request, $user, 'suspendre');

        $user->forceFill(['suspended_at' => now(), 'suspension_reason' => $data['reason']])->save();
        $user->tokens()->delete(); // déconnexion immédiate
        Audit::log('user.suspend', 'user', $user->id, ['reason' => $data['reason']]);

        return response()->json(['message' => 'Compte suspendu.', 'user' => $user->fresh()]);
    }

    public function unsuspend(User $user)
    {
        $user->forceFill(['suspended_at' => null, 'suspension_reason' => null])->save();
        Audit::log('user.unsuspend', 'user', $user->id);
        Notifier::send($user, 'account.restored', 'Compte rétabli', 'Votre compte Desby est de nouveau actif.', '/');

        return response()->json(['message' => 'Compte réactivé.', 'user' => $user->fresh()]);
    }

    // Génère un mot de passe temporaire (ou applique celui fourni), déconnecte l'utilisateur de partout
    public function resetPassword(Request $request, User $user)
    {
        $request->validate(['password' => ['nullable', Password::min(8)]]);
        $this->guardSelf($request, $user, 'réinitialiser le mot de passe de');

        $plain = $request->password ?: Str::password(12, true, true, true, false);
        $user->update(['password' => $plain]);
        $user->tokens()->delete();

        Audit::log('user.reset_password', 'user', $user->id);
        Notifier::send($user, 'account.password', 'Mot de passe réinitialisé', 'Un administrateur a réinitialisé votre mot de passe. Changez-le dès votre prochaine connexion.', '/');
        $this->mailCredentials($user, $plain, 'Votre mot de passe Desby a été réinitialisé');

        return response()->json([
            'message' => 'Mot de passe réinitialisé. Transmettez-le à l\'utilisateur de manière sécurisée.',
            'temporary_password' => $plain,
        ]);
    }

    public function changeRole(Request $request, User $user)
    {
        $data = $request->validate(['role' => ['required', 'in:client,artisan,admin']]);
        $this->guardSelf($request, $user, 'changer le rôle de');

        if ($data['role'] === 'artisan' && !$user->artisanProfile) {
            return response()->json(['message' => "Cet utilisateur n'a pas de profil artisan : créez plutôt un compte artisan."], 422);
        }

        $old = $user->role;
        $user->forceFill(['role' => $data['role']])->save();
        $user->tokens()->delete();
        Audit::log('user.role', 'user', $user->id, ['from' => $old, 'to' => $data['role']]);

        return response()->json(['message' => 'Rôle modifié.', 'user' => $user->fresh()]);
    }

    public function destroy(Request $request, User $user)
    {
        $this->guardSelfAndAdmins($request, $user, 'supprimer');

        $request->validate(['confirm_email' => ['required', 'in:' . $user->email]], [
            'confirm_email.in' => "Saisissez l'adresse email exacte du compte pour confirmer la suppression.",
        ]);

        Audit::log('user.delete', 'user', $user->id, ['email' => $user->email, 'role' => $user->role]);
        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'Compte supprimé définitivement.']);
    }

    private function guardSelf(Request $request, User $user, string $verb): void
    {
        abort_if($request->user()->id === $user->id, 422, "Vous ne pouvez pas $verb votre propre compte depuis cet écran.");
    }

    private function guardSelfAndAdmins(Request $request, User $user, string $verb): void
    {
        $this->guardSelf($request, $user, $verb);
        abort_if($user->role === 'admin', 422, "Impossible de $verb un autre administrateur.");
    }

    private function mailCredentials(User $user, string $plain, string $subject): void
    {
        try {
            Mail::raw("Bonjour {$user->first_name},\n\nEmail : {$user->email}\nMot de passe temporaire : {$plain}\n\nChangez-le dès votre connexion.\n— L'équipe Desby", function ($m) use ($user, $subject) {
                $m->to($user->email)->subject($subject);
            });
        } catch (\Throwable $e) {
            \Log::warning('Email identifiants non envoyé : ' . $e->getMessage());
        }
    }
}
