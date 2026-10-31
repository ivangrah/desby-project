<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Announcement extends Model
{
    protected $fillable = ['admin_id', 'title', 'body', 'audience', 'user_id', 'level', 'is_banner', 'is_active', 'expires_at', 'recipients'];
    protected $casts = ['is_banner' => 'boolean', 'is_active' => 'boolean', 'expires_at' => 'datetime'];

    public function target(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
