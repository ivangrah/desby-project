<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Support\Facades\URL;

class KycDocument extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'document_type',
        'front_url',
        'back_url',
        'selfie_url',
        'status',
        'rejection_reason',
        'reviewed_by',
        'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'reviewed_at' => 'datetime',
        ];
    }

    // Les documents vivent sur un disque privé : la colonne stocke un chemin
    // relatif, jamais une URL. À la sérialisation, on émet une URL signée à
    // durée limitée (personne ne peut deviner ni conserver l'accès indéfiniment).
    protected function frontUrl(): Attribute
    {
        return Attribute::get(fn ($value) => $this->signedUrl($value, 'front'));
    }

    protected function backUrl(): Attribute
    {
        return Attribute::get(fn ($value) => $this->signedUrl($value, 'back'));
    }

    protected function selfieUrl(): Attribute
    {
        return Attribute::get(fn ($value) => $this->signedUrl($value, 'selfie'));
    }

    private function signedUrl(?string $value, string $field): ?string
    {
        if (!$value) {
            return null;
        }
        // Ancien format (fichier encore sur le disque public) : tel quel
        if (str_starts_with($value, 'http')) {
            return $value;
        }
        return URL::temporarySignedRoute('files.kyc', now()->addHours(6), [
            'kyc' => $this->id,
            'field' => $field,
        ]);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }
}
