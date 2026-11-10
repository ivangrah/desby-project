<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Message;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;

// Source unique des droits d'un utilisateur : offre en cours (ou offre gratuite de son public), limites et consommation.
// Les droits sont lus en direct sur l'offre : si l'administrateur la modifie, tous les abonnés en profitent immédiatement.
class Entitlements
{
    public static function audience(User $user): string
    {
        return $user->role === 'client' ? 'client' : 'artisan';
    }

    public static function defaultPlan(string $audience): ?Plan
    {
        return Plan::where('audience', $audience)->where('is_default', true)->first();
    }

    // Abonnement valide de l'utilisateur (null = aucun ou échu)
    public static function subscription(User $user): ?Subscription
    {
        $sub = $user->relationLoaded('subscription') ? $user->subscription : $user->subscription()->first();
        return $sub && $sub->isEntitled() ? $sub : null;
    }

    public static function plan(User $user): ?Plan
    {
        $sub = static::subscription($user);
        $plan = $sub ? Plan::where('code', $sub->plan)->first() : null;
        return $plan ?? static::defaultPlan(static::audience($user));
    }

    public static function isPaid(User $user): bool
    {
        $plan = static::plan($user);
        return $plan && $plan->price > 0;
    }

    // Limite numérique : null = illimité
    public static function limit(User $user, string $key): ?int
    {
        $plan = static::plan($user);
        return $plan ? $plan->{$key} : 0;
    }

    public static function can(User $user, string $flag): bool
    {
        $plan = static::plan($user);
        return $plan ? (bool) $plan->{$flag} : false;
    }

    // Consommation actuelle, pour afficher des jauges et appliquer les limites
    public static function usage(User $user): array
    {
        if ($user->role === 'client') {
            return [
                'favorites' => $user->favoriteArtisans()->count(),
                'bookings' => Booking::where('client_id', $user->id)->whereIn('status', ['en_attente', 'confirmee', 'en_cours'])->count(),
                'offers' => Message::where('sender_id', $user->id)->where('type', 'offer')->where('created_at', '>=', now()->startOfMonth())->count(),
                'video' => Message::where('sender_id', $user->id)->where('type', 'video')->where('created_at', '>=', now()->startOfMonth())->count(),
            ];
        }

        $profile = $user->artisanProfile;
        return [
            'portfolio' => $profile ? $profile->portfolios()->count() : 0,
            'boosts' => (int) optional(static::subscription($user))->boosts_used,
            'video' => Message::where('sender_id', $user->id)->where('type', 'video')->where('created_at', '>=', now()->startOfMonth())->count(),
        ];
    }

    // Nombre atteint ? Retourne null si OK, sinon le message à afficher
    public static function blocked(User $user, string $limitKey, string $usageKey, string $what): ?string
    {
        $limit = static::limit($user, $limitKey);
        if ($limit === null) {
            return null;
        }
        if (static::usage($user)[$usageKey] >= $limit) {
            $plan = static::plan($user);
            return "Limite atteinte ({$limit} {$what}) avec votre formule {$plan->name}. Passez à une formule supérieure pour en avoir davantage.";
        }
        return null;
    }
}
