<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Booking extends Model
{
    use HasFactory;

    protected $fillable = [
        'client_id',
        'artisan_id',
        'category_id',
        'status',
        'description',
        'address',
        'latitude',
        'longitude',
        'scheduled_at',
        'started_at',
        'completed_at',
        'estimated_price',
        'final_price',
        'cancellation_reason',
        'deposit_amount',
        // Escrow / garantie « Satisfait ou Refait »
        'escrow_status',
        'paid_at',
        'released_at',
        'parent_booking_id',
        'guarantee_claimed',
        // Tracking « style VTC »
        'eta_minutes',
        'artisan_latitude',
        'artisan_longitude',
        'tracking_active',
        'location_shared_at',
    ];

    protected $casts = [
        'scheduled_at' => 'datetime',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
        'paid_at' => 'datetime',
        'released_at' => 'datetime',
        'estimated_price' => 'float',
        'final_price' => 'float',
        'guarantee_claimed' => 'boolean',
        'tracking_active' => 'boolean',
        'eta_minutes' => 'integer',
        'deposit_amount' => 'integer',
        'location_shared_at' => 'datetime',
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function artisan(): BelongsTo
    {
        return $this->belongsTo(User::class, 'artisan_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function review(): HasOne
    {
        return $this->hasOne(Review::class);
    }

    public function conversation(): HasOne
    {
        return $this->hasOne(Conversation::class);
    }
}
