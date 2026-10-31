<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Review extends Model
{
    use HasFactory;

    protected $fillable = [
        'booking_id',
        'client_id',
        'artisan_id',
        'rating',
        'punctuality_rating',
        'quality_rating',
        'value_rating',
        'communication_rating',
        'comment',
        'artisan_reply',
        'is_reported',
        'report_reason',
        'is_visible',
    ];

    protected $casts = [
        'rating' => 'integer',
        'punctuality_rating' => 'integer',
        'quality_rating' => 'integer',
        'value_rating' => 'integer',
        'communication_rating' => 'integer',
        'is_reported' => 'boolean',
        'is_visible' => 'boolean',
    ];

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(User::class, 'client_id');
    }

    public function artisan(): BelongsTo
    {
        return $this->belongsTo(User::class, 'artisan_id');
    }
}
