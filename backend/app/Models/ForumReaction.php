<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class ForumReaction extends Model
{
    protected $fillable = ['reactable_type', 'reactable_id', 'user_id'];

    public function reactable(): MorphTo { return $this->morphTo(); }
    public function user() { return $this->belongsTo(User::class); }
}
