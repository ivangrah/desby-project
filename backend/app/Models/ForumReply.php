<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ForumReply extends Model
{
    protected $fillable = ['thread_id', 'user_id', 'body', 'photo'];

    public function user() { return $this->belongsTo(User::class); }
    public function thread() { return $this->belongsTo(ForumThread::class, 'thread_id'); }
    public function reactions() { return $this->morphMany(ForumReaction::class, 'reactable'); }
}
