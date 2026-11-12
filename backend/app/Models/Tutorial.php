<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Tutorial extends Model
{
    protected $fillable = ['artisan_id', 'category_id', 'title', 'description', 'video_path', 'thumbnail_path', 'price', 'purchase_count', 'rating', 'status', 'rejection_reason'];

    protected function casts(): array
    {
        return ['price' => 'integer', 'purchase_count' => 'integer', 'rating' => 'float'];
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'artisan_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function purchases()
    {
        return $this->hasMany(TutorialPurchase::class);
    }
}
