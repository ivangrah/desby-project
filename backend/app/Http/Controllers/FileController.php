<?php

namespace App\Http\Controllers;

use App\Models\KycDocument;
use App\Models\Message;
use App\Models\Tutorial;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Service des fichiers privés (documents KYC, pièces jointes de messages).
 *
 * Les fichiers vivent sur le disque privé et ne sont accessibles que par une
 * URL signée à durée limitée (générée par les accessors des modèles). La
 * signature HMAC garantit que personne ne peut deviner l'URL ; elle expire
 * au bout de 6 heures et doit être régénérée (le frontend la reçoit à chaque
 * chargement des messages ou du dossier KYC).
 */
class FileController extends Controller
{
    private const FIELDS = ['front', 'back', 'selfie'];

    public function kyc(Request $request, KycDocument $kyc, string $field): BinaryFileResponse
    {
        abort_unless($request->hasValidSignature(), 403, 'Signature invalide.');
        abort_unless(in_array($field, self::FIELDS, true), 404);

        $path = $kyc->getRawOriginal($field . '_url');
        // Ancien format : fichier encore sur le disque public
        if ($path && str_starts_with($path, 'http')) {
            $rel = str_replace(Storage::disk('public')->url(''), '', $path);
            abort_unless($rel !== $path && Storage::disk('public')->exists($rel), 404);
            return response()->file(Storage::disk('public')->path($rel), [
                'Content-Type' => Storage::disk('public')->mimeType($rel) ?: 'application/octet-stream',
            ]);
        }

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Content-Type' => Storage::disk('local')->mimeType($path) ?: 'application/octet-stream',
        ]);
    }

    // Pièce jointe d'un devis : seul le propriétaire de la demande ou le technicien s'ayant répondu peut y accéder
    public function quoteAttachment(Request $request, \App\Models\QuoteResponse $quoteResponse): BinaryFileResponse
    {
        abort_unless($request->hasValidSignature(), 403, 'Signature invalide.');

        $path = $quoteResponse->getRawOriginal('attachment_path');
        abort_unless($path, 404);

        if (str_starts_with((string) $path, 'http')) {
            $rel = str_replace(Storage::disk('public')->url(''), '', $path);
            abort_unless($rel !== $path && Storage::disk('public')->exists($rel), 404);
            return response()->file(Storage::disk('public')->path($rel), [
                'Content-Type' => $quoteResponse->attachment_mime ?: 'application/octet-stream',
                'Content-Disposition' => 'inline; filename="' . str_replace(['\"', '"'], ['', ''], (string) ($quoteResponse->attachment_name ?: 'document')) . '"',
            ]);
        }

        abort_unless(Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Content-Type' => $quoteResponse->attachment_mime ?: Storage::disk('local')->mimeType($path) ?: 'application/octet-stream',
            'Content-Disposition' => 'inline; filename="' . str_replace(['\"', '"'], ['', ''], (string) ($quoteResponse->attachment_name ?: 'document')) . '"',
        ]);
    }

    public function message(Request $request, Message $message): BinaryFileResponse
    {
        abort_unless($request->hasValidSignature(), 403, 'Signature invalide.');

        $path = $message->getRawOriginal('file_url');
        abort_unless($path, 404);

        if (str_starts_with($path, 'http')) {
            $rel = str_replace(Storage::disk('public')->url(''), '', $path);
            abort_unless($rel !== $path && Storage::disk('public')->exists($rel), 404);
            return response()->file(Storage::disk('public')->path($rel), [
                'Content-Type' => Storage::disk('public')->mimeType($rel) ?: 'application/octet-stream',
            ]);
        }

        abort_unless(Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Content-Type' => Storage::disk('local')->mimeType($path) ?: 'application/octet-stream',
        ]);
    }

    // Vidéo d'un tutoriel (disque privé) : l'URL signée courte durée est émise
    // uniquement aux utilisateurs autorisés (acheteur, auteur, admin, ou tuto gratuit publié).
    public function tutorial(Request $request, Tutorial $tutorial): BinaryFileResponse
    {
        abort_unless($request->hasValidSignature(), 403, 'Signature invalide.');

        $path = $tutorial->getRawOriginal('video_path');
        abort_unless($path, 404);

        // Compatibilité : anciennes vidéos encore sur le disque public
        if (str_starts_with((string) $path, 'http')) {
            $rel = str_replace(Storage::disk('public')->url(''), '', $path);
            abort_unless($rel !== $path && Storage::disk('public')->exists($rel), 404);
            return response()->file(Storage::disk('public')->path($rel), [
                'Content-Type' => Storage::disk('public')->mimeType($rel) ?: 'video/mp4',
                'Content-Disposition' => 'inline',
            ]);
        }
        if (Storage::disk('public')->exists($path) && !Storage::disk('local')->exists($path)) {
            return response()->file(Storage::disk('public')->path($path), [
                'Content-Type' => Storage::disk('public')->mimeType($path) ?: 'video/mp4',
                'Content-Disposition' => 'inline',
            ]);
        }

        abort_unless(Storage::disk('local')->exists($path), 404);

        return response()->file(Storage::disk('local')->path($path), [
            'Content-Type' => Storage::disk('local')->mimeType($path) ?: 'video/mp4',
            'Content-Disposition' => 'inline',
        ]);
    }
}
