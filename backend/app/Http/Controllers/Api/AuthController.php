<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ArtisanProfile;
use App\Models\Subscription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rules\Password;
use Carbon\Carbon;

class AuthController extends Controller
{
    // Inscription (Client ou Artisan)
    public function register(Request $request)
    {
        try {
            $validated = $request->validate([
                'first_name' => ['required', 'string', 'max:255'],
                'last_name' => ['required', 'string', 'max:255'],
                'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email', new \App\Rules\DeliverableEmail],
                'phone' => ['required', 'string', 'regex:/^(\+225[0-9]{10}|\+(?!225)[1-9][0-9]{7,14})$/', 'unique:users,phone'],
                'password' => ['required', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()->symbols()],
                'role' => ['required', 'in:client,artisan'],
                'city' => ['nullable', 'string', 'max:255'],
                'accepted_terms' => ['required', 'accepted'],
                // Rattachement parrainage (code saisi ou issu du lien de partage)
                'referral_code' => ['nullable', 'string', 'max:6', 'regex:/^[A-Za-z0-9]{6}$/'],
                // Champs spécifiques Artisan
                'bio' => ['nullable', 'string'],
                'experience_years' => ['nullable', 'integer', 'min:0'],
                'intervention_zones' => ['nullable', 'array'],
                'pricing' => ['nullable', 'array'],
                'category_ids' => ['nullable', 'array'],
            ], [
                // Messages personnalisés en français
                'first_name.required' => 'Le prénom est obligatoire.',
                'last_name.required' => 'Le nom de famille est obligatoire.',
                'email.required' => 'L\'adresse email est obligatoire.',
                'email.email' => 'L\'adresse email n\'est pas valide.',
                'email.unique' => 'Cette adresse email est déjà utilisée.',
                'phone.required' => 'Le numéro de téléphone est obligatoire.',
                'phone.regex' => 'Numéro invalide : choisissez le pays puis saisissez le numéro (10 chiffres pour la Côte d\'Ivoire).',
                'phone.unique' => 'Ce numéro de téléphone est déjà utilisé.',
                'password.required' => 'Le mot de passe est obligatoire.',
                'password.confirmed' => 'Les mots de passe ne correspondent pas.',
                'password.min' => 'Le mot de passe doit contenir au moins 8 caractères.',
                'role.required' => 'Le type de compte est obligatoire.',
                'role.in' => 'Le type de compte doit être client ou artisan.',
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => $e->errors(),
            ], 422);
        }

        // Note: Le cast 'hashed' sur le modèle User gère le hachage automatiquement.
        // Ne pas utiliser Hash::make() ici car le mot de passe sera hashé 2 fois.
        // forceCreate : le rôle vient de l'entrée validée (in:client,artisan) ;
        // il n'est pas dans $fillable pour empêcher toute escalade de privilèges
        $user = User::forceCreate([
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'password' => $validated['password'],
            'role' => $validated['role'],
            'city' => $validated['city'] ?? null,
            'is_verified' => false,
            'referral_code' => \App\Services\Referral::generateCode(),
        ]);

        // Rattache le filleul à son parrain (sans jamais rattacher un compte à lui-même)
        if (!empty($validated['referral_code'])) {
            $referrer = User::where('referral_code', strtoupper($validated['referral_code']))->first();
            if ($referrer && $referrer->id !== $user->id) {
                $user->update(['referred_by_id' => $referrer->id]);
            }
        }

        if ($user->role === 'artisan') {
            // Création du profil artisan
            $profile = ArtisanProfile::forceCreate([
                'user_id' => $user->id,
                'bio' => $validated['bio'] ?? null,
                'experience_years' => $validated['experience_years'] ?? 0,
                'intervention_zones' => $validated['intervention_zones'] ?? [],
                'pricing' => $validated['pricing'] ?? ['min' => 0, 'max' => 0, 'type' => 'intervention'],
                'is_approved' => false,
                'verification_status' => 'pending',
            ]);

            if (!empty($validated['category_ids'])) {
                $profile->categories()->attach($validated['category_ids']);
            }

            // Création d'un abonnement par défaut (Free)
            Subscription::create([
                'user_id' => $user->id,
                'plan' => 'free',
                'status' => 'active',
                'started_at' => now(),
                'expires_at' => now()->addYears(10),
                'features' => ['badge' => false, 'portfolio_limit' => 3, 'search_boost' => false],
            ]);
        }

        $token = $user->createToken('auth_token')->plainTextToken;
        // 5 sessions maximum par compte : les plus anciennes sont révoquées
        $keep = $user->tokens()->latest('id')->limit(5)->pluck('id');
        $user->tokens()->whereNotIn('id', $keep)->delete();

        // Code de vérification envoyé par email : le compte reste limité tant qu'il n'est pas saisi
        $otp = \App\Services\EmailOtp::send($user);

        return response()->json([
            'message' => 'Inscription réussie. Un code de vérification vous a été envoyé par email.',
            'otp_sent' => $otp['sent'],
            'retry_after' => $otp['retry_after'],
            'user' => $user->load('artisanProfile'),
            'access_token' => $token,
            'token_type' => 'Bearer',
        ], 201);
    }

    // Connexion
    public function login(Request $request)
    {
        try {
            $request->validate([
                'email' => ['required', 'string', 'email'],
                'password' => ['required', 'string'],
            ], [
                'email.required' => 'L\'adresse email est obligatoire.',
                'email.email' => 'L\'adresse email n\'est pas valide.',
                'password.required' => 'Le mot de passe est obligatoire.',
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => $e->errors(),
            ], 422);
        }

        if (!Auth::attempt($request->only('email', 'password'))) {
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => [
                    'email' => ['Identifiants incorrects. Vérifiez votre email et mot de passe.'],
                ],
            ], 422);
        }

        $user = User::where('email', $request->email)->firstOrFail();

        if ($user->isSuspended()) {
            Auth::logout();
            return response()->json([
                'message' => 'Votre compte est suspendu.' . ($user->suspension_reason ? ' Motif : ' . $user->suspension_reason : ''),
            ], 403);
        }

        $m = \App\Models\Setting::maintenance();
        if ($m['enabled'] && $user->role !== 'admin') {
            return response()->json(['maintenance' => true, 'message' => $m['message'], 'eta' => $m['eta']], 503);
        }

        $token = $user->createToken('auth_token')->plainTextToken;
        // 5 sessions maximum par compte : les plus anciennes sont révoquées
        $keep = $user->tokens()->latest('id')->limit(5)->pluck('id');
        $user->tokens()->whereNotIn('id', $keep)->delete();

        // Charger les relations selon le rôle
        $relations = [];
        $relations[] = 'subscription';
        if ($user->role === 'artisan') {
            $relations[] = 'artisanProfile.categories';
        }

        return response()->json([
            'message' => 'Connexion réussie.',
            'user' => $user->load($relations),
            'access_token' => $token,
            'token_type' => 'Bearer',
        ]);
    }

    // Connexion / inscription via Google (jeton d'identité Google Identity Services)
    public function google(Request $request)
    {
        $data = $request->validate([
            'credential' => ['required', 'string', 'max:4096'],
            'role' => ['nullable', 'in:client,artisan'],
            'phone' => ['nullable', 'string', 'regex:/^(\+225[0-9]{10}|\+(?!225)[1-9][0-9]{7,14})$/'],
        ]);

        $clientId = config('services.google.client_id');
        if (!$clientId) {
            return response()->json(['message' => 'La connexion Google n\'est pas configurée.'], 503);
        }

        try {
            $url = 'https://oauth2.googleapis.com/tokeninfo';
            $res = \App\Support\SafeHttp::request($url, ['oauth2.googleapis.com'])
                ->timeout(8)
                ->get($url, ['id_token' => $data['credential']]);
        } catch (\Throwable $e) {
            return response()->json(['message' => 'Impossible de joindre Google. Réessayez.'], 502);
        }
        $g = $res->json();
        // Le jeton doit être valide, émis pour NOTRE application et porter un email confirmé par Google
        if (!$res->ok() || ($g['aud'] ?? null) !== $clientId
            || !in_array($g['iss'] ?? '', ['accounts.google.com', 'https://accounts.google.com'], true)
            || !filter_var($g['email_verified'] ?? false, FILTER_VALIDATE_BOOLEAN)
            || empty($g['email'])) {
            return response()->json(['message' => 'Connexion Google refusée : jeton invalide.'], 401);
        }

        $email = strtolower($g['email']);
        $user = User::where('email', $email)->first();

        if (!$user) {
            // Nouveau compte : il faut choisir le type de compte et fournir un téléphone
            if (empty($data['role']) || empty($data['phone'])) {
                return response()->json([
                    'needs_signup' => true,
                    'profile' => [
                        'first_name' => $g['given_name'] ?? '',
                        'last_name' => $g['family_name'] ?? '',
                        'email' => $email,
                        'picture' => $g['picture'] ?? null,
                    ],
                ]);
            }
            if (User::where('phone', $data['phone'])->exists()) {
                return response()->json(['message' => 'Erreurs de validation.', 'errors' => ['phone' => ['Ce numéro de téléphone est déjà utilisé.']]], 422);
            }

            $user = User::forceCreate([
                'first_name' => $g['given_name'] ?? explode('@', $email)[0],
                'last_name' => $g['family_name'] ?? '-',
                'email' => $email,
                'phone' => $data['phone'],
                'password' => Str::random(40),
                'role' => $data['role'],
                'is_verified' => false,
            ]);
            $user->forceFill(['email_verified_at' => now()])->save();
            $newGoogleUser = true;

            if ($user->role === 'artisan') {
                ArtisanProfile::forceCreate([
                    'user_id' => $user->id,
                    'experience_years' => 0,
                    'intervention_zones' => [],
                    'pricing' => ['min' => 0, 'max' => 0, 'type' => 'intervention'],
                    'is_approved' => false,
                    'verification_status' => 'pending',
                ]);
            }
            Subscription::create([
                'user_id' => $user->id,
                'plan' => 'free',
                'status' => 'active',
                'started_at' => now(),
                'expires_at' => now()->addYears(10),
                'features' => ['badge' => false, 'portfolio_limit' => 3, 'search_boost' => false],
            ]);
        } elseif (!$user->email_verified_at) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }
        if (!empty($newGoogleUser)) \App\Services\EmailOtp::welcome($user);

        if ($user->isSuspended()) {
            return response()->json(['message' => 'Votre compte est suspendu.' . ($user->suspension_reason ? ' Motif : ' . $user->suspension_reason : '')], 403);
        }
        $m = \App\Models\Setting::maintenance();
        if ($m['enabled'] && $user->role !== 'admin') {
            return response()->json(['maintenance' => true, 'message' => $m['message'], 'eta' => $m['eta']], 503);
        }

        $token = $user->createToken('auth_token')->plainTextToken;
        $keep = $user->tokens()->latest('id')->limit(5)->pluck('id');
        $user->tokens()->whereNotIn('id', $keep)->delete();

        $relations = ['subscription'];
        if ($user->role === 'artisan') $relations[] = 'artisanProfile.categories';

        return response()->json([
            'message' => 'Connexion réussie.',
            'user' => $user->load($relations),
            'access_token' => $token,
            'token_type' => 'Bearer',
        ]);
    }

    // Mot de passe oublié — Envoie un code/lien de réinitialisation par email
    public function forgotPassword(Request $request)
    {
        try {
            $request->validate([
                'email' => ['required', 'string', 'email'],
            ], [
                'email.required' => 'L\'adresse email est obligatoire.',
                'email.email' => 'L\'adresse email n\'est pas valide.',
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => $e->errors(),
            ], 422);
        }

        $user = User::where('email', $request->email)->first();

        // Réponse identique que le compte existe ou non : on ne révèle pas quelles adresses sont inscrites
        $generic = response()->json([
            'message' => 'Si un compte existe avec cette adresse email, un lien de réinitialisation a été envoyé.',
        ]);
        if (!$user || $user->isSuspended()) {
            return $generic;
        }

        // Générer un token de réinitialisation
        $token = Str::random(64);

        // Supprimer les anciens tokens pour cet email
        DB::table('password_reset_tokens')->where('email', $request->email)->delete();

        // Insérer le nouveau token
        DB::table('password_reset_tokens')->insert([
            'email' => $request->email,
            'token' => Hash::make($token),
            'created_at' => Carbon::now(),
        ]);

        // Construire le lien de réinitialisation
        $frontendUrl = config('app.frontend_url', 'http://localhost:5173');
        $resetLink = $frontendUrl . '/reset-password?token=' . $token . '&email=' . urlencode($request->email);

        // Envoyer l'email
        try {
            Mail::send([], [], function ($message) use ($user, $resetLink) {
                $message->to($user->email, $user->first_name . ' ' . $user->last_name)
                    ->subject('Desby — Réinitialisation de votre mot de passe')
                    ->html(
                        '<div style="font-family: DM Sans, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; background: #F4F5F7;">'
                        . '<div style="background: white; padding: 40px; border-radius: 8px; border-top: 4px solid #6B1D2F;">'
                        . '<h1 style="font-family: Cormorant Garamond, serif; color: #6B1D2F; font-size: 28px; margin-bottom: 20px;">Réinitialisation du mot de passe</h1>'
                        . '<p style="color: #333; font-size: 16px; line-height: 1.6;">Bonjour <strong>' . e($user->first_name) . '</strong>,</p>'
                        . '<p style="color: #555; font-size: 15px; line-height: 1.6;">Vous avez demandé la réinitialisation de votre mot de passe sur <strong>Desby</strong>. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe :</p>'
                        . '<div style="text-align: center; margin: 35px 0;">'
                        . '<a href="' . e($resetLink) . '" style="display: inline-block; background: #6B1D2F; color: white; padding: 14px 40px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px;">Réinitialiser mon mot de passe</a>'
                        . '</div>'
                        . '<p style="color: #999; font-size: 13px; line-height: 1.5;">Ce lien expirera dans <strong>60 minutes</strong>. Si vous n\'avez pas demandé cette réinitialisation, vous pouvez ignorer cet email.</p>'
                        . '<hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">'
                        . '<p style="color: #bbb; font-size: 12px; text-align: center;">© ' . date('Y') . ' Desby — Plateforme artisanale de Côte d\'Ivoire</p>'
                        . '</div>'
                        . '</div>'
                    );
            });
        } catch (\Exception $e) {
            // Log l'erreur mais ne pas exposer les détails au client
            \Log::error('Erreur envoi email password reset: ' . $e->getMessage());
        }

        return $generic;
    }

    // Réinitialisation du mot de passe avec le token
    public function resetPassword(Request $request)
    {
        try {
            $request->validate([
                'email' => ['required', 'string', 'email'],
                'token' => ['required', 'string'],
                'password' => ['required', 'confirmed', Password::min(8)->letters()->mixedCase()->numbers()->symbols()],
            ], [
                'email.required' => 'L\'adresse email est obligatoire.',
                'email.email' => 'L\'adresse email n\'est pas valide.',
                'token.required' => 'Le jeton de réinitialisation est obligatoire.',
                'password.required' => 'Le nouveau mot de passe est obligatoire.',
                'password.confirmed' => 'Les mots de passe ne correspondent pas.',
                'password.min' => 'Le mot de passe doit contenir au moins 8 caractères.',
            ]);
        } catch (ValidationException $e) {
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => $e->errors(),
            ], 422);
        }

        // Vérifier le token
        $record = DB::table('password_reset_tokens')
            ->where('email', $request->email)
            ->first();

        if (!$record) {
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => [
                    'email' => ['Ce lien de réinitialisation est invalide ou a expiré.'],
                ],
            ], 422);
        }

        // Vérifier que le token correspond
        if (!Hash::check($request->token, $record->token)) {
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => [
                    'token' => ['Ce lien de réinitialisation est invalide.'],
                ],
            ], 422);
        }

        // Vérifier l'expiration (60 minutes)
        if (Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $request->email)->delete();
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => [
                    'token' => ['Ce lien de réinitialisation a expiré. Veuillez en demander un nouveau.'],
                ],
            ], 422);
        }

        // Mettre à jour le mot de passe
        $user = User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json([
                'message' => 'Erreurs de validation.',
                'errors' => [
                    'email' => ['Aucun compte trouvé avec cette adresse email.'],
                ],
            ], 422);
        }

        $user->update([
            'password' => $request->password, // Le cast 'hashed' gère le hachage
        ]);
        // Avoir reçu le lien de réinitialisation prouve que la boîte mail est bien la sienne
        if (!$user->email_verified_at) $user->forceFill(['email_verified_at' => now()])->save();

        // Supprimer le token utilisé
        DB::table('password_reset_tokens')->where('email', $request->email)->delete();

        // Révoquer tous les tokens existants pour forcer la reconnexion
        $user->tokens()->delete();

        return response()->json([
            'message' => 'Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant vous connecter.',
        ]);
    }

    // Déconnexion
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Déconnexion réussie.'
        ]);
    }

    // Profil de l'utilisateur connecté
    public function user(Request $request)
    {
        $user = $request->user();
        $relations = ['subscription'];

        if ($user->role === 'artisan') {
            $relations[] = 'artisanProfile.categories';
            $relations[] = 'artisanProfile.portfolios';
        }

        return response()->json([
            'user' => $user->load($relations)
        ]);
    }
}
