<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Alias polymorphiques : 'thread' / 'reply' (comme stocké dans forum_reactions)
        \Illuminate\Database\Eloquent\Relations\Relation::morphMap([
            'thread' => \App\Models\ForumThread::class,
            'reply' => \App\Models\ForumReply::class,
        ]);

        // Garde-fou : le mode debug est impossible en production, même si .env est mal réglé
        if ($this->app->isProduction()) {
            config(['app.debug' => false]);

            // Secrets illisibles par les autres utilisateurs du serveur (0600), comme chez Fabric
            if (config('security.auto_harden_permissions', true)) {
                $env = base_path('.env');
                if (is_file($env)) {
                    @chmod($env, 0600);
                }
            }
        }

        \Illuminate\Support\Facades\Mail::extend('brevo', fn () => new \App\Mail\BrevoTransport((string) config('services.brevo.key')));

        $email = fn (Request $r) => strtolower((string) $r->input('email'));
        $tooMany = fn ($message) => fn (Request $request, array $headers) => response()->json(['message' => $message], 429, $headers);

        // Connexion : 5 essais par minute pour un même compte depuis une même adresse, 30 par minute pour une adresse IP
        RateLimiter::for('login', fn (Request $r) => [
            Limit::perMinute(5)->by('login|' . $email($r) . '|' . $r->ip())->response($tooMany('Trop de tentatives de connexion. Patientez une minute avant de réessayer.')),
            Limit::perMinute(30)->by('login-ip|' . $r->ip())->response($tooMany('Trop de tentatives de connexion depuis cette adresse. Patientez une minute.')),
        ]);

        // Mot de passe oublié / réinitialisation : évite le « bombardement » d'emails et les essais de jetons
        RateLimiter::for('password', fn (Request $r) => [
            Limit::perMinute(3)->by('pwd|' . $email($r) . '|' . $r->ip())->response($tooMany('Trop de demandes. Réessayez dans quelques minutes.')),
            Limit::perHour(20)->by('pwd-ip|' . $r->ip())->response($tooMany('Trop de demandes depuis cette adresse. Réessayez plus tard.')),
        ]);

        // Création de comptes : freine la fabrication de faux comptes
        RateLimiter::for('register', fn (Request $r) => [
            Limit::perHour(10)->by('reg|' . $r->ip())->response($tooMany('Trop d\'inscriptions depuis cette adresse. Réessayez plus tard.')),
        ]);

        // Messages et offres : évite le spam entre utilisateurs
        RateLimiter::for('messages', fn (Request $r) => [
            Limit::perMinute(30)->by('msg|' . ($r->user()?->id ?? $r->ip()))->response($tooMany('Vous envoyez trop de messages. Patientez un instant.')),
        ]);

        // Réservations : évite le spam de demandes envoyées aux techniciens
        RateLimiter::for('bookings', fn (Request $r) => [
            Limit::perMinute(6)->by('book|' . ($r->user()?->id ?? $r->ip()))->response($tooMany('Trop de demandes de réservation. Patientez un instant.')),
        ]);

        // Avis : limite le brigading de notes et de réponses
        RateLimiter::for('reviews', fn (Request $r) => [
            Limit::perMinute(5)->by('rev|' . ($r->user()?->id ?? $r->ip()))->response($tooMany('Trop d\'avis envoyés. Patientez un instant.')),
        ]);

        // Paiements : limite la création de transactions et les appels vers la passerelle
        RateLimiter::for('payments', fn (Request $r) => [
            Limit::perMinute(5)->by('pay|' . ($r->user()?->id ?? $r->ip()))->response($tooMany('Trop de tentatives de paiement. Patientez une minute.')),
        ]);

        // Uploads d'avatar : évite de remplir le disque
        RateLimiter::for('avatar', fn (Request $r) => [
            Limit::perMinute(3)->by('ava|' . ($r->user()?->id ?? $r->ip()))->response($tooMany('Trop d\'envois d\'image. Patientez un instant.')),
        ]);

        // Dossier KYC : quelques essais suffisent (les documents sont volumineux)
        RateLimiter::for('kyc', fn (Request $r) => [
            Limit::perMinutes(10, 8)->by('kyc|' . ($r->user()?->id ?? $r->ip()))->response($tooMany('Trop de tentatives d\'envoi de vos documents. Patientez quelques minutes avant de réessayer.')),
        ]);
    }
}
