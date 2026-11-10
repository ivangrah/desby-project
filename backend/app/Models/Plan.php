<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Plan extends Model
{
    protected $fillable = [
        'code', 'audience', 'name', 'description', 'price', 'duration_days', 'portfolio_limit', 'boosts_count',
        'favorites_limit', 'bookings_limit', 'offers_limit', 'is_default',
        'badge', 'search_boost', 'analytics', 'priority_support', 'guarantee', 'desby_card', 'poster_profile', 'video_calls', 'video_calls_limit', 'perks', 'is_popular', 'is_active', 'sort_order',
    ];

    protected $casts = [
        'duration_days' => 'integer',
        'portfolio_limit' => 'integer',
        'boosts_count' => 'integer',
        'price' => 'integer',
        'perks' => 'array',
        'badge' => 'boolean',
        'search_boost' => 'boolean',
        'analytics' => 'boolean',
        'priority_support' => 'boolean',
        'guarantee' => 'boolean',
        'desby_card' => 'boolean',
        'poster_profile' => 'boolean',
        'video_calls' => 'boolean',
        'video_calls_limit' => 'integer',
        'is_popular' => 'boolean',
        'is_active' => 'boolean',
        'is_default' => 'boolean',
    ];

    // Instantané des avantages conservé sur l'abonnement (affichage de secours). Les droits réels sont lus en direct sur l'offre.
    public function features(): array
    {
        return [
            'badge' => $this->badge,
            'portfolio_limit' => $this->portfolio_limit,
            'search_boost' => $this->search_boost,
            'boosts_count' => $this->boosts_count,
            'analytics' => $this->analytics,
            'priority_support' => $this->priority_support,
            'guarantee' => $this->guarantee,
            'favorites_limit' => $this->favorites_limit,
            'bookings_limit' => $this->bookings_limit,
            'offers_limit' => $this->offers_limit,
        ];
    }
}
