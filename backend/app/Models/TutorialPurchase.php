<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TutorialPurchase extends Model
{
    protected $fillable = ['user_id', 'tutorial_id', 'amount', 'platform_fee', 'artisan_amount', 'status', 'payment_reference', 'transaction_id', 'paid_at'];

    protected function casts(): array
    {
        return ['paid_at' => 'datetime', 'amount' => 'integer', 'platform_fee' => 'integer', 'artisan_amount' => 'integer'];
    }

    public function tutorial() { return $this->belongsTo(Tutorial::class); }
    public function buyer() { return $this->belongsTo(User::class, 'user_id'); }
}
