<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BookingEntryCode extends Model
{
    protected $fillable = ['booking_id', 'code_hash', 'plain_code', 'sent_at', 'expires_at', 'attempts'];

    protected function casts(): array
    {
        return ['sent_at' => 'datetime', 'expires_at' => 'datetime', 'attempts' => 'integer'];
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }
}
