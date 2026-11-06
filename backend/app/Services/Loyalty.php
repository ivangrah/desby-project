<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\User;

// Fidélisation des clients : plus le client a de réservations terminées sur la
// plateforme, plus il monte en palier et profite d'une remise sur ses formules.
// Paliers et remises lus en direct ici pour rester pilotables depuis le code/admin.
class Loyalty
{
    public const TIERS = [
        ['key' => 'fidèle', 'min' => 3, 'label' => 'Client fidèle', 'discount' => 5],
        ['key' => 'vip', 'min' => 10, 'label' => 'Client VIP', 'discount' => 10],
    ];

    // Nombre de réservations terminées d'un client
    public static function completed(User $user): int
    {
        if ($user->role !== 'client') {
            return 0;
        }

        return Booking::where('client_id', $user->id)->where('status', 'terminee')->count();
    }

    // Palier atteint (null = aucun palier atteint)
    public static function tier(User $user): ?array
    {
        $done = static::completed($user);
        $reached = null;

        foreach (self::TIERS as $tier) {
            if ($done >= $tier['min']) {
                $reached = $tier;
            }
        }

        return $reached;
    }

    // Palier suivant à atteindre (null = palier maximum atteint)
    public static function next(User $user): ?array
    {
        $done = static::completed($user);

        foreach (self::TIERS as $tier) {
            if ($done < $tier['min']) {
                return $tier;
            }
        }

        return null;
    }

    // Badge affiché (« Client fidèle », « Client VIP »)
    public static function badge(User $user): ?string
    {
        return static::tier($user)['label'] ?? null;
    }

    // Badge calculé à partir d'un nombre déjà connu de réservations terminées
    // (évite une requête par réservation quand on liste l'historique d'un technicien)
    public static function badgeForCount(int $done): ?string
    {
        $reached = null;

        foreach (self::TIERS as $tier) {
            if ($done >= $tier['min']) {
                $reached = $tier;
            }
        }

        return $reached['label'] ?? null;
    }

    // Remise en % appliquée aux formules payantes du client
    public static function discount(User $user): int
    {
        return (int) (static::tier($user)['discount'] ?? 0);
    }

    // Payload complet pour l'API (tableau de bord client)
    public static function summary(User $user): array
    {
        $tier = static::tier($user);
        $next = static::next($user);
        $done = static::completed($user);

        return [
            'completed_bookings' => $done,
            'badge' => $tier['label'] ?? null,
            'discount' => (int) ($tier['discount'] ?? 0),
            'next' => $next ? [
                'label' => $next['label'],
                'min' => $next['min'],
                'remaining' => $next['min'] - $done,
                'discount' => $next['discount'],
            ] : null,
        ];
    }
}
