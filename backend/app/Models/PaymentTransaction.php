<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PaymentTransaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'booking_id',
        'subscription_plan',
        'amount',
        'discount_percent',
        'original_amount',
        'reference',
        'status',
        'payment_id',
        'invoice_number',
        'method',
        'paid_at',
    ];

    protected $casts = ['paid_at' => 'datetime'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    // Paiement rattaché à une intervention (séquestre) ; null pour un abonnement.
    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }
}
