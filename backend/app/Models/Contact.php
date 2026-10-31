<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Contact extends Model
{
    protected $fillable = ['user_id', 'contact_id', 'deals_count', 'last_deal_at', 'last_booking_id'];
    protected $casts = ['last_deal_at' => 'datetime'];

    public function contact(): BelongsTo
    {
        return $this->belongsTo(User::class, 'contact_id');
    }

    // Enregistre un marché conclu et noté : les deux personnes deviennent (ou restent) contacts l'une de l'autre
    public static function record(int $clientId, int $artisanId, int $bookingId): bool
    {
        $isNew = false;
        foreach ([[$clientId, $artisanId], [$artisanId, $clientId]] as [$owner, $other]) {
            $row = static::firstOrNew(['user_id' => $owner, 'contact_id' => $other]);
            if ($row->exists) {
                $row->deals_count++;
            } else {
                $row->deals_count = 1;
                $isNew = true;
            }
            $row->last_deal_at = now();
            $row->last_booking_id = $bookingId;
            $row->save();
        }

        return $isNew;
    }
}
