<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QuoteRequest extends Model
{
    protected $fillable = ['user_id', 'category_id', 'title', 'description', 'city', 'budget', 'desired_date', 'status'];

    protected function casts(): array
    {
        return ['budget' => 'float', 'desired_date' => 'date:Y-m-d'];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function responses()
    {
        return $this->hasMany(QuoteResponse::class);
    }
}
