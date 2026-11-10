<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\URL;

class Message extends Model
{
    use HasFactory;

    protected $fillable = [
        'conversation_id',
        'sender_id',
        'content',
        'type',
        'file_url',
        'offer_amount',
        'offer_status',
        'quote_items',
        'booking_id',
        'reply_to_id',
        'read_at',
    ];

    protected $casts = [
        'read_at' => 'datetime',
        // Lignes d'un devis : le total (offer_amount) est toujours recalculé côté serveur
        'quote_items' => 'array',
    ];

    // Pièce jointe sur disque privé : la colonne stocke un chemin relatif ;
    // à la sérialisation on émet une URL signée à durée limitée.
    protected function fileUrl(): Attribute
    {
        return Attribute::get(function ($value) {
            if (!$value) {
                return null;
            }
            if (str_starts_with($value, 'http')) {
                return $value;
            }
            return URL::temporarySignedRoute('files.message', now()->addHours(6), [
                'message' => $this->id,
            ]);
        });
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function sender(): BelongsTo
    {
        return $this->belongsTo(User::class, 'sender_id');
    }
}
