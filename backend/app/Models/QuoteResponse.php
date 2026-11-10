<?php

namespace App\Models;

use Illuminate\Support\Facades\URL;
use Illuminate\Database\Eloquent\Model;

class QuoteResponse extends Model
{
    protected $fillable = ['quote_request_id', 'artisan_id', 'amount', 'message', 'status', 'booking_id', 'attachment_path', 'attachment_name', 'attachment_mime'];

    protected function casts(): array
    {
        return ['amount' => 'float'];
    }

    public function request()
    {
        return $this->belongsTo(QuoteRequest::class, 'quote_request_id');
    }

    public function artisan()
    {
        return $this->belongsTo(User::class, 'artisan_id');
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    // URL signée à durée limitée pour télécharger la pièce jointe (6 h)
    public function attachmentUrl(): ?string
    {
        $path = $this->getRawOriginal('attachment_path');
        if (!$path) {
            return null;
        }
        if (str_starts_with((string) $path, 'http')) {
            return $path; // legacy : fichier sur le disque public
        }
        return URL::temporarySignedRoute('files.quote', now()->addHours(6), ['quoteResponse' => $this->id]);
    }

    protected $appends = ['attachment_url'];

    public function getAttachmentUrlAttribute(): ?string
    {
        return $this->attachmentUrl();
    }
}
