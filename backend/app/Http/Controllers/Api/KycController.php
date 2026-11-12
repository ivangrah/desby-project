<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KycDocument;
use App\Models\User;
use App\Services\Audit;
use App\Services\Notifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class KycController extends Controller
{
    // Soumission des documents d'identité (le client ou l'artisan connecté)
    public function submit(Request $request): JsonResponse
    {
        $data = $request->validate([
            'document_type' => ['required', 'in:cni,passport,permis,attestation'],
            'front' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'back' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'selfie' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'document_type.in' => 'Type de document inconnu.',
            'front.required' => 'Le recto du document est requis.',
            'front.mimes' => 'Format du recto invalide (JPG, PNG ou WebP).',
            'front.max' => 'Le recto ne doit pas dépasser 2 Mo.',
            'front.uploaded' => 'Le recto n\'a pas pu être envoyé (image trop lourde). Réessayez avec une photo plus légère.',
            'back.mimes' => 'Format du verso invalide (JPG, PNG ou WebP).',
            'back.max' => 'Le verso ne doit pas dépasser 2 Mo.',
            'back.uploaded' => 'Le verso n\'a pas pu être envoyé (image trop lourde). Réessayez avec une photo plus légère.',
            'selfie.required' => 'Un selfie tenant votre document est requis pour confirmer votre identité.',
            'selfie.mimes' => 'Format du selfie invalide (JPG, PNG ou WebP).',
            'selfie.max' => 'Le selfie ne doit pas dépasser 2 Mo.',
            'selfie.uploaded' => 'Le selfie n\'a pas pu être envoyé (image trop lourde). Réessayez avec une photo plus légère.',
        ]);

        $user = $request->user();

        // Un dossier déjà en attente ne peut pas être doublé
        if ($user->kyc_status === 'pending') {
            return response()->json(['message' => 'Un dossier est déjà en cours d\'examen.'], 422);
        }

        // Le verso est exigé pour les documents recto/verso
        if (in_array($data['document_type'], ['cni', 'permis'], true) && !$request->hasFile('back')) {
            return response()->json(['message' => 'Le verso du document est requis pour ce type de pièce.'], 422);
        }

        $labels = ['front' => 'recto', 'back' => 'verso', 'selfie' => 'selfie'];
        $hashes = [];
        foreach (['front', 'back', 'selfie'] as $field) {
            if (!$request->hasFile($field)) continue;
            $file = $request->file($field);
            $this->assertValidKycImage($file, $labels[$field]);
            $hash = hash_file('sha256', $file->getRealPath());
            if (in_array($hash, $hashes, true)) {
                throw ValidationException::withMessages([$field => ['Chaque image doit être différente (recto, verso et selfie ne peuvent pas être identiques).']]);
            }
            $hashes[] = $hash;
        }

        $dir = 'kyc/' . $user->id;
        // Disque privé : les documents d'identité ne sont jamais accessibles sans
        // contrôle — ils sont servis par une URL signée à durée limitée
        $store = function ($file) use ($dir) {
            if (!$file) return null;
            $ext = $this->safeKycExtension($file);
            $name = bin2hex(random_bytes(16)) . '.' . $ext;
            return $file->storeAs($dir, $name, 'local');
        };

        // Une nouvelle soumission remplace les anciens dossiers (refusés ou obsolètes)
        KycDocument::where('user_id', $user->id)->where('status', '!=', 'approved')->get()->each(function ($old) {
            foreach (['front_url', 'back_url', 'selfie_url'] as $field) {
                $value = $old->getRawOriginal($field);
                if (!$value) {
                    continue;
                }
                if (str_starts_with($value, 'http')) {
                    // Ancien format : URL publique
                    $rel = str_replace(Storage::disk('public')->url(''), '', $value);
                    if ($rel !== $value && Storage::disk('public')->exists($rel)) {
                        Storage::disk('public')->delete($rel);
                    }
                } elseif (Storage::disk('local')->exists($value)) {
                    Storage::disk('local')->delete($value);
                }
            }
            $old->delete();
        });

        $document = KycDocument::create([
            'user_id' => $user->id,
            'document_type' => $data['document_type'],
            'front_url' => $store($request->file('front')),
            'back_url' => $store($request->file('back')),
            'selfie_url' => $store($request->file('selfie')),
            'status' => 'pending',
        ]);

        $user->forceFill(['kyc_status' => 'pending'])->save();

        // Alerte les admins (notification in-app, pas d'email)
        User::where('role', 'admin')->get()->each(function ($admin) use ($user) {
            Notifier::send($admin, 'kyc.submitted', 'Nouvelle vérification d\'identité',
                $user->first_name . ' ' . $user->last_name . ' a soumis ses documents KYC.',
                '/admin/dashboard/kyc');
        });

        return response()->json([
            'message' => 'Documents reçus. Votre vérification est en cours d\'examen.',
            'kyc_status' => 'pending',
            'document' => $document,
        ], 201);
    }

    // Statut KYC de l'utilisateur connecté
    public function status(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'kyc_status' => $user->kyc_status ?? 'none',
            'document' => $user->latestKycDocument,
        ]);
    }

    // ------------------------------------------------------------------
    // Administration
    // ------------------------------------------------------------------

    // Historique et files de dossiers : ?status=pending|approved|rejected|all (par défaut : pending)
    public function pending(Request $request): JsonResponse
    {
        $status = $request->query('status', 'pending');
        $allowed = ['pending', 'approved', 'rejected', 'all'];
        if (!in_array($status, $allowed, true)) {
            $status = 'pending';
        }

        $query = KycDocument::with(['user:id,first_name,last_name,email,role,avatar,city', 'reviewer:id,first_name,last_name'])->latest();

        if ($status !== 'all') {
            $query->where('status', $status);
        }

        $documents = $query->get();

        return response()->json(['data' => $documents]);
    }

    // Validation stricte d'une image KYC : fichier réellement image, type autorisé,
    // dimensions lisibles, pas un fichier déguisé. (La conformité au type de document
    // choisi reste vérifiée par l'administrateur lors de la revue.)
    private function assertValidKycImage($file, string $label): void
    {
        $path = $file->getRealPath();
        $allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];

        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $detected = $finfo ? finfo_file($finfo, $path) : null;
        if ($finfo) finfo_close($finfo);

        if (!$detected || !in_array($detected, $allowedMimes, true)) {
            throw ValidationException::withMessages([$label === 'recto' ? 'front' : ($label === 'verso' ? 'back' : 'selfie') => ["Le fichier du {$label} n'est pas une image valide (JPG, PNG ou WebP requis)."]]);
        }

        $info = @getimagesize($path);
        if ($info === false) {
            $field = $label === 'recto' ? 'front' : ($label === 'verso' ? 'back' : 'selfie');
            throw ValidationException::withMessages([$field => ["L'image du {$label} est corrompue ou illisible. Prenez une nouvelle photo."]]);
        }

        [$width, $height, $type] = $info;
        $allowedTypes = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP];
        if (!in_array($type, $allowedTypes, true)) {
            $field = $label === 'recto' ? 'front' : ($label === 'verso' ? 'back' : 'selfie');
            throw ValidationException::withMessages([$field => ["Le format du {$label} n'est pas autorisé."]]);
        }

        $minSide = min($width, $height);
        $maxSide = max($width, $height);
        $field = $label === 'recto' ? 'front' : ($label === 'verso' ? 'back' : 'selfie');
        if ($minSide < 400 || $maxSide < 600) {
            throw ValidationException::withMessages([$field => ["La photo du {$label} est trop petite pour être lisible. Utilisez une image d'au moins 600 px sur le côté le plus long."]]);
        }
        if ($maxSide > 10000 || $minSide > 10000) {
            throw ValidationException::withMessages([$field => ["La photo du {$label} est trop grande."]]);
        }

        $ratio = $maxSide / max(1, $minSide);
        if ($ratio > 8) {
            throw ValidationException::withMessages([$field => ["La photo du {$label} ne semble pas être un document ou un selfie valide (proportions incorrectes)."]]);
        }
    }

    private function safeKycExtension($file): string
    {
        $path = $file->getRealPath();
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $detected = $finfo ? finfo_file($finfo, $path) : null;
        if ($finfo) finfo_close($finfo);
        return match ($detected) {
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => 'jpg',
        };
    }

    // Approuver ou refuser un dossier
    public function review(Request $request, KycDocument $kyc): JsonResponse
    {
        $data = $request->validate([
            'action' => ['required', 'in:approve,reject'],
            'rejection_reason' => ['required_if:action,reject', 'nullable', 'string', 'max:500'],
        ]);

        if ($kyc->status !== 'pending') {
            return response()->json(['message' => 'Ce dossier a déjà été traité.'], 422);
        }

        $approved = $data['action'] === 'approve';

        // Auto-définir le selfie KYC comme avatar public si l'utilisateur n'en a pas déjà un
        if ($approved && empty($kyc->user->avatar)) {
            try {
                if (Storage::disk('local')->exists($kyc->selfie_url)) {
                    $ext = pathinfo($kyc->selfie_url, PATHINFO_EXTENSION) ?: 'jpg';
                    $dest = 'avatars/' . str_pad((string) $kyc->user->id, 6, '0', STR_PAD_LEFT) . '-selfie.' . $ext;
                    $read = Storage::disk('local')->readStream($kyc->selfie_url);
                    Storage::disk('public')->writeStream($dest, $read);
                    $kyc->user->update(['avatar' => Storage::disk('public')->url($dest)]);
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Avatar KYC non dupliqué pour user {$kyc->user_id}: " . $e->getMessage());
            }
        }

        $kyc->update([
            'status' => $approved ? 'approved' : 'rejected',
            'rejection_reason' => $approved ? null : ($data['rejection_reason'] ?: 'Document illisible ou non conforme.'),
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
        ]);

        $kyc->user->forceFill([
            'kyc_status' => $approved ? 'approved' : 'rejected',
            'kyc_verified_at' => $approved ? now() : null,
            'is_verified' => $approved,
        ])->save();

        // KYC = source de vérité : une identité vérifiée valide aussi le profil artisan
        $artisanProfile = $kyc->user?->artisanProfile;
        if ($artisanProfile) {
            $artisanProfile->forceFill($approved
                ? ['is_approved' => true, 'verification_status' => 'verified', 'approved_at' => now()]
                : ['is_approved' => false, 'verification_status' => 'rejected']
            )->save();
        }

        Notifier::send($kyc->user, 'kyc.' . ($approved ? 'approved' : 'rejected'),
            $approved ? 'Identité vérifiée' : 'Vérification refusée',
            $approved
                ? 'Votre identité est vérifiée. Messagerie et réservations sont débloquées.'
                : 'Motif : ' . $kyc->rejection_reason . ' Vous pouvez soumettre de nouveaux documents.',
            $kyc->user->role === 'artisan' ? '/artisan/dashboard' : '/dashboard');

        // Traçabilité : chaque décision d'éligibilité est enregistrée dans le journal d'audit
        Audit::log($approved ? 'kyc.approve' : 'kyc.reject', 'kyc', $kyc->id, [
            'user_id' => $kyc->user_id,
            'document_type' => $kyc->document_type,
            'rejection_reason' => $kyc->rejection_reason,
        ]);

        return response()->json([
            'message' => $approved ? 'Dossier approuvé.' : 'Dossier refusé.',
            'data' => $kyc->fresh('user'),
        ]);
    }
}
