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

class KycController extends Controller
{
    // Soumission des documents d'identité (le client ou l'artisan connecté)
    public function submit(Request $request): JsonResponse
    {
        $data = $request->validate([
            'document_type' => ['required', 'in:cni,passport,permis,attestation'],
            'front' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'back' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'selfie' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'document_type.in' => 'Type de document inconnu.',
            'front.required' => 'Le recto du document est requis.',
            'front.image' => 'Le recto doit être une image.',
            'front.mimes' => 'Format du recto invalide (JPG, PNG ou WebP).',
            'front.max' => 'Le recto ne doit pas dépasser 2 Mo.',
            'front.uploaded' => 'Le recto n\'a pas pu être envoyé (image trop lourde). Réessayez avec une photo plus légère.',
            'back.max' => 'Le verso ne doit pas dépasser 2 Mo.',
            'back.uploaded' => 'Le verso n\'a pas pu être envoyé (image trop lourde). Réessayez avec une photo plus légère.',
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

        $dir = 'kyc/' . $user->id;
        // Disque privé : les documents d'identité ne sont jamais accessibles sans
        // contrôle — ils sont servis par une URL signée à durée limitée
        $store = function ($file, string $sub) use ($dir) {
            return $file ? $file->store($dir, 'local') : null;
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
            'front_url' => $store($request->file('front'), 'front'),
            'back_url' => $store($request->file('back'), 'back'),
            'selfie_url' => $store($request->file('selfie'), 'selfie'),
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
