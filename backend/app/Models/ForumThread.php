<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ForumThread extends Model
{
    protected $fillable = ['category_id', 'user_id', 'title', 'body', 'photo', 'pinned', 'locked', 'views', 'is_reported', 'report_reason'];

    protected function casts(): array
    {
        return ['pinned' => 'boolean', 'locked' => 'boolean',
            'is_reported' => 'boolean', 'views' => 'integer'];
    }

    public function user() { return $this->belongsTo(User::class); }
    public function category() { return $this->belongsTo(ForumCategory::class, 'category_id'); }
    public function replies() { return $this->hasMany(ForumReply::class, 'thread_id')->orderBy('created_at'); }
    public function reactions() { return $this->morphMany(ForumReaction::class, 'reactable'); }
}
