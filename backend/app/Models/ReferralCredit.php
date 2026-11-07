<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReferralCredit extends Model
{
    protected $fillable = ['user_id', 'source_user_id', 'amount', 'reason', 'source_payment_id', 'consumed', 'consumed_at', 'consumed_payment_id'];

    protected function casts(): array
    {
        return ['amount' => 'integer', 'consumed' => 'boolean', 'consumed_at' => 'datetime'];
    }
}
