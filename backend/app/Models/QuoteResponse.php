<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QuoteResponse extends Model
{
    protected $fillable = ['quote_request_id', 'artisan_id', 'amount', 'message', 'status', 'booking_id'];

    protected function casts(): array
    {
        return ['amount' => 'float'];
    }

    public function request()
    {
        return $this->belongsTo(QuoteRequest::class, 'quote_request_id');
    }

    public function artisan()
    {
        return $this->belongsTo(User::class, 'artisan_id');
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }
}
