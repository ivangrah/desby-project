<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ArtisanProfile extends Model
{
    use HasFactory;

    protected static function booted(): void
    {
        // Génère le public_id au moment de la création, si absent
        static::creating(function (self $profile) {
            if (empty($profile->public_id)) {
                do {
                    $code = 'DB-' . strtoupper(bin2hex(random_bytes(4)));
                } while (self::where('public_id', $code)->exists());
                $profile->public_id = $code;
            }
        });
    }

    protected $fillable = [
        'user_id',
        'bio',
        'experience_years',
        'intervention_zones',
        'pricing',
    ];

    // Champs sensibles (approbation, stats, boost) : jamais assignables de masse —
    // ils ne changent que via forceFill, dans des endpoints contrôlés (admin,
    // revue d'avis, boost), pour empêcher toute auto-approbation ou triche.
    public const PRIVILEGED_FIELDS = [
        'is_approved',
        'average_rating',
        'total_reviews',
        'total_bookings',
        'verification_status',
        'approved_at',
        'views_count',
        'boosted_until',
    ];

    protected $casts = [
        'intervention_zones' => 'array',
        'pricing' => 'array',
        'is_approved' => 'boolean',
        'approved_at' => 'datetime',
        'boosted_until' => 'datetime',
        'average_rating' => 'float',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'artisan_category');
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'artisan_id', 'user_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'artisan_id', 'user_id');
    }

    public function availabilities(): HasMany
    {
        return $this->hasMany(Availability::class);
    }

    public function portfolios(): HasMany
    {
        return $this->hasMany(Portfolio::class);
    }
}
