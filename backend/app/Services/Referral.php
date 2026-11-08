<?php

namespace App\Services;

use App\Models\PaymentTransaction;
use App\Models\ReferralCredit;
use App\Models\User;

// Programme de parrainage : 1 000 FCFA crédités au parrain dès que son filleul fait
// son premier achat (abonnement payant ou première intervention réglée). Plafonds anti-abus.
class Referral
{
    public const CREDIT = 1000;
    public const MAX_CREDITS_PER_REFERRER = 20;

    // Parrainage désactivé temporairement : passer REFERRAL_ENABLED=true au retour
    public static function enabled(): bool { return (bool) config('services.referrals.enabled', false); }

    public static function generateCode(): string
    {
        do {
            $code = strtoupper(substr(str_shuffle('ABCDEFGHJKLMNPQRSTUVWXYZ23456789'), 0, 6));
        } while (User::where('referral_code', $code)->exists());

        return $code;
    }

    // Rattache le filleul à son parrain (au premier règlement réussi), si pas déjà fait
    public static function mintFor(PaymentTransaction $transaction): void
    {
        if (!static::enabled()) { return; }
        $userId = $transaction->user_id;
        if (!$userId) {
            return;
        }
        $user = User::find($userId);
        $referrer = $user && $user->referred_by_id ? User::find($user->referred_by_id) : null;
        if (!$referrer) {
            return;
        }
        // Un seul crédit par filleul, quel que soit le type d'achat
        if (ReferralCredit::where('source_user_id', $user->id)->exists()) {
            return;
        }
        if (ReferralCredit::where('user_id', $referrer->id)->count() >= self::MAX_CREDITS_PER_REFERRER) {
            return; // plafond anti-abus atteint
        }

        ReferralCredit::create([
            'user_id' => $referrer->id,
            'source_user_id' => $user->id,
            'amount' => self::CREDIT,
            'reason' => $transaction->subscription_plan ? 'subscription' : 'booking',
            'source_payment_id' => $transaction->id,
        ]);

        Notifier::send($referrer, 'referral.earned', 'Parrainage : +' . self::CREDIT . ' FCFA',
            ($user->first_name ?: 'Votre filleul') . ' a fait son premier achat. Vos 1 000 FCFA de fidélité sont disponibles.',
            $referrer->role === 'artisan' ? '/artisan/dashboard/profile' : '/dashboard/profile');
    }

    // Crédits disponibles d'un utilisateur (cumulé)
    public static function available(User $user): int
    {
        if (!static::enabled()) { return 0; }
        return (int) ReferralCredit::where('user_id', $user->id)->where('consumed', false)->sum('amount');
    }

    // Consomme les crédits les plus anciens pour un achat donné (enregistre leur utilisation)
    public static function consume(User $user, int $amountNeeded, PaymentTransaction $transaction): int
    {
        if (!static::enabled() || $amountNeeded <= 0) {
            return 0;
        }
        $credits = ReferralCredit::where('user_id', $user->id)->where('consumed', false)->oldest()->get();
        $consumed = 0;
        foreach ($credits as $credit) {
            if ($consumed >= $amountNeeded) {
                break;
            }
            $credit->update([
                'consumed' => true,
                'consumed_at' => now(),
                'consumed_payment_id' => $transaction->id,
            ]);
            $consumed += $credit->amount;
        }

        return $consumed;
    }

    // Restitue les crédits consommés si le paiement échoue
    public static function restore(PaymentTransaction $transaction): void
    {
        ReferralCredit::where('consumed_payment_id', $transaction->id)->update([
            'consumed' => false,
            'consumed_at' => null,
            'consumed_payment_id' => null,
        ]);
    }
}
