<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

// Code de vérification à 6 chiffres : valable 10 min, 5 essais, renvoi toutes les 60 s, 5 envois par heure
class EmailOtp
{
    public const TTL_MIN = 10;
    public const COOLDOWN = 60;
    public const MAX_ATTEMPTS = 5;
    public const MAX_SENDS_PER_HOUR = 5;

    /** @return array{sent:bool, retry_after:int, message:?string} */
    public static function send(User $user): array
    {
        $row = DB::table('email_otps')->where('user_id', $user->id)->first();
        $now = now();

        if ($row?->last_sent_at && ($wait = (int) ceil(self::COOLDOWN - $now->diffInSeconds($row->last_sent_at, true))) > 0 && $row->email === $user->email) {
            return ['sent' => false, 'retry_after' => $wait, 'message' => "Patientez $wait secondes avant de redemander un code."];
        }

        $fresh = !$row || !$row->hour_started_at || $now->diffInMinutes($row->hour_started_at, true) >= 60;
        $hourStart = $fresh ? $now : $row->hour_started_at;
        $sends = $fresh ? 0 : (int) $row->sends_in_hour;
        if ($sends >= self::MAX_SENDS_PER_HOUR) {
            return ['sent' => false, 'retry_after' => 3600, 'message' => 'Trop de codes demandés. Réessayez dans une heure.'];
        }

        // Jamais de code écrit dans un journal ou une boîte factice en production : un vrai service d'envoi est exigé
        if (app()->environment('production') && in_array(config('mail.default'), ['log', 'array'], true)) {
            Log::critical("Vérification email impossible : MAIL_MAILER=" . config('mail.default') . " n'est pas autorisé en production.");
            return ['sent' => false, 'retry_after' => 0, 'message' => "L'envoi d'emails n'est pas disponible pour le moment. Réessayez plus tard."];
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        DB::table('email_otps')->updateOrInsert(['user_id' => $user->id], [
            'email' => $user->email,
            'code_hash' => Hash::make($code),
            'expires_at' => $now->copy()->addMinutes(self::TTL_MIN),
            'attempts' => 0,
            'last_sent_at' => $now,
            'sends_in_hour' => $sends + 1,
            'hour_started_at' => $hourStart,
            'created_at' => $row->created_at ?? $now,
            'updated_at' => $now,
        ]);

        try {
            Mail::send('emails.otp', ['user' => $user, 'code' => $code, 'minutes' => self::TTL_MIN], function ($m) use ($user) {
                $m->to($user->email)->subject('Votre code de vérification Desby');
            });
        } catch (\Throwable $e) {
            Log::error('OTP non envoyé à ' . $user->email . ' : ' . $e->getMessage());
            return ['sent' => false, 'retry_after' => 0, 'message' => "L'email n'a pas pu être envoyé. Réessayez dans un instant."];
        }

        return ['sent' => true, 'retry_after' => self::COOLDOWN, 'message' => null];
    }

    /** @return array{ok:bool, message:?string} */
    public static function verify(User $user, string $code): array
    {
        $row = DB::table('email_otps')->where('user_id', $user->id)->first();
        if (!$row || $row->email !== $user->email) {
            return ['ok' => false, 'message' => 'Aucun code actif. Demandez un nouveau code.'];
        }
        if (now()->greaterThan($row->expires_at)) {
            return ['ok' => false, 'message' => 'Ce code a expiré. Demandez-en un nouveau.'];
        }
        if ($row->attempts >= self::MAX_ATTEMPTS) {
            return ['ok' => false, 'message' => 'Trop de tentatives. Demandez un nouveau code.'];
        }
        if (!Hash::check($code, $row->code_hash)) {
            DB::table('email_otps')->where('user_id', $user->id)->increment('attempts');
            $left = self::MAX_ATTEMPTS - $row->attempts - 1;
            return ['ok' => false, 'message' => $left > 0 ? "Code incorrect. Il vous reste $left essai(s)." : 'Code incorrect. Demandez un nouveau code.'];
        }

        DB::table('email_otps')->where('user_id', $user->id)->delete();
        $user->forceFill(['email_verified_at' => now()])->save();
        self::welcome($user);
        return ['ok' => true, 'message' => null];
    }

    // Message de bienvenue (email + notification) envoyé une seule fois, à la confirmation de l'adresse
    public static function welcome(User $user): void
    {
        try {
            Mail::send('emails.welcome', ['user' => $user], fn ($m) => $m->to($user->email)->subject('Bienvenue sur Desby, ' . $user->first_name . ' !'));
        } catch (\Throwable $e) {
            Log::warning('Email de bienvenue non envoyé à ' . $user->email . ' : ' . $e->getMessage());
        }
        Notifier::send($user, 'welcome', 'Bienvenue sur Desby 🎉', $user->role === 'artisan'
            ? 'Complétez votre profil pour être visible : notre équipe le vérifiera rapidement.'
            : 'Trouvez le bon artisan : recherchez, comparez, discutez et réservez en toute confiance.',
            $user->role === 'artisan' ? '/artisan/dashboard/profile' : '/search');
    }
}
