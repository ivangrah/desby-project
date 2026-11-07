<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// Notation du client par le technicien (après intervention terminée). Visibilité interne : techniciens et plateforme.
class ClientReview extends Model
{
    protected $fillable = ['booking_id', 'reviewer_id', 'reviewed_id', 'rating', 'comment'];

    protected function casts(): array
    {
        return ['rating' => 'integer'];
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function reviewed()
    {
        return $this->belongsTo(User::class, 'reviewed_id');
    }
}
