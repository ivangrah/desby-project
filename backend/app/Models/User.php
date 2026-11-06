<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'first_name',
        'last_name',
        'email',
        'phone',
        'password',
        'avatar',
        'city',
    ];

    // Champs sensibles (rôle, vérifications, suspension) : jamais assignables de
    // masse — ils ne changent que via forceFill, dans des endpoints contrôlés
    // (admin, revue KYC, paiement), pour empêcher toute escalade de privilèges.
    public const PRIVILEGED_FIELDS = [
        'role',
        'is_verified',
        'email_verified_at',
        'suspended_at',
        'suspension_reason',
        'kyc_status',
        'kyc_verified_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_verified' => 'boolean',
            'suspended_at' => 'datetime',
            'kyc_verified_at' => 'datetime',
        ];
    }

    // Un utilisateur peut avoir un profil d'artisan
    public function artisanProfile(): HasOne
    {
        return $this->hasOne(ArtisanProfile::class);
    }

    // Réservations en tant que client
    public function bookingsAsClient(): HasMany
    {
        return $this->hasMany(Booking::class, 'client_id');
    }

    // Réservations en tant qu'artisan
    public function bookingsAsArtisan(): HasMany
    {
        return $this->hasMany(Booking::class, 'artisan_id');
    }

    // Avis rédigés
    public function reviewsAsClient(): HasMany
    {
        return $this->hasMany(Review::class, 'client_id');
    }

    // Avis reçus (en tant qu'artisan)
    public function reviewsAsArtisan(): HasMany
    {
        return $this->hasMany(Review::class, 'artisan_id');
    }

    // Favoris d'un client (artisans favoris)
    public function favoriteArtisans(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'favorites', 'client_id', 'artisan_id')->withTimestamps();
    }

    // Clients qui ont cet artisan en favori
    public function favoritedByClients(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'favorites', 'artisan_id', 'client_id')->withTimestamps();
    }

    // Abonnement d'un artisan
    public function subscription(): HasOne
    {
        return $this->hasOne(Subscription::class, 'user_id');
    }

    public function isSuspended(): bool
    {
        return $this->suspended_at !== null;
    }

    // Documents de vérification d'identité (KYC)
    public function kycDocuments(): HasMany
    {
        return $this->hasMany(KycDocument::class);
    }

    // Dernier dossier KYC soumis
    public function latestKycDocument(): HasOne
    {
        return $this->hasOne(KycDocument::class)->latestOfMany();
    }

    public function isKycVerified(): bool
    {
        return $this->kyc_status === 'approved';
    }

    // Helper pour savoir si l'utilisateur est admin
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    // Helper pour savoir si l'utilisateur est artisan
    public function isArtisan(): bool
    {
        return $this->role === 'artisan';
    }
}
