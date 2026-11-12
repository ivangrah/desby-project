<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tutorial;
use App\Models\TutorialPurchase;
use App\Models\Booking;
use App\Services\Entitlements;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;

// Catalogue public de tutoriels vidéo publiés par des artisans vérifiés.
class TutorialController extends Controller
{
    private function authUser(Request $request)
    {
        return $request->user() ?: auth('sanctum')->user();
    }

    private function thumbnailUrl(?string $path): ?string
    {
        if (!$path) return null;
        if (str_starts_with($path, 'http')) return $path;
        return Storage::disk('public')->url($path);
    }

    private function videoUrl(Tutorial $tutorial): ?string
    {
        $path = $tutorial->getRawOriginal('video_path') ?: $tutorial->video_path;
        if (!$path) return null;
        // URL signée courte durée : le fichier vidéo est privé et n'est pas servi via /storage
        if (!str_starts_with((string) $path, 'http') && (Storage::disk('local')->exists($path) || !Storage::disk('public')->exists($path))) {
            return URL::temporarySignedRoute('files.tutorial', now()->addMinutes(30), ['tutorial' => $tutorial->id]);
        }
        // Compatibilité anciens fichiers publics
        if (str_starts_with((string) $path, 'http')) return $path;
        return Storage::disk('public')->url($path);
    }

    public function index(Request $request)
    {
        $q = Tutorial::with(['author:id,first_name,last_name,avatar', 'category:id,name,slug'])
            ->where('status', 'published')
            ->orderByDesc('purchase_count')
            ->orderByDesc('id');

        if ($request->filled('category_id')) {
            $q->where('category_id', $request->integer('category_id'));
        }
        if ($request->filled('q')) {
            $s = $request->string('q');
            $q->where(fn ($sub) => $sub->where('title', 'like', '%'.$s.'%')->orWhere('description', 'like', '%'.$s.'%'));
        }

        $rows = $q->paginate($request->integer('per_page', 12));

        return response()->json([
            'tutorials' => collect($rows->items())->map(fn ($t) => [
                'id' => $t->id,
                'title' => $t->title,
                'description' => $t->description,
                'price' => $t->price,
                'thumbnail' => $this->thumbnailUrl($t->thumbnail_path),
                'rating' => $t->rating,
                'purchase_count' => $t->purchase_count,
                'author' => ['first_name' => $t->author?->first_name, 'last_name' => $t->author?->last_name, 'avatar' => $t->author?->avatar],
                'category' => $t->category ? ['id'=>$t->category->id, 'name' => $t->category->name] : null,
                'created_at' => $t->created_at?->toIso8601String(),
            ]),
            'pagination' => ['current_page' => $rows->currentPage(), 'last_page' => $rows->lastPage(), 'total' => $rows->total()],
        ]);
    }

    public function show(Request $request, Tutorial $tutorial)
    {
        $user = $this->authUser($request);
        $isOwner = $tutorial->artisan_id === $user?->id;
        $isAdmin = $user?->role === 'admin';
        $owned = ($tutorial->status === 'published' && $tutorial->price === 0)
            || $isOwner || $isAdmin
            || ($user && TutorialPurchase::where('tutorial_id', $tutorial->id)->where('user_id', $user->id)->where('status', 'completed')->exists());

        $canPublish = $tutorial->status === 'published';
        if (!$canPublish && !$isOwner && !$isAdmin) {
            return response()->json(['message' => 'Tutoriel introuvable.'], 404);
        }

        return response()->json([
            'tutorial' => [
                'id' => $tutorial->id,
                'title' => $tutorial->title,
                'description' => $tutorial->description,
                'price' => $tutorial->price,
                'purchase_count' => $tutorial->purchase_count,
                'rating' => $tutorial->rating,
                'status' => $tutorial->status,
                'rejection_reason' => $tutorial->rejection_reason,
                'category' => $tutorial->category ? ['id' => $tutorial->category->id, 'name' => $tutorial->category->name] : null,
                'author' => ['first_name' => $tutorial->author?->first_name, 'last_name' => $tutorial->author?->last_name, 'avatar' => $tutorial->author?->avatar],
                'owned' => $owned,
                'thumbnail' => $this->thumbnailUrl($tutorial->thumbnail_path),
                'video_url' => $owned ? $this->videoUrl($tutorial) : null,
                'created_at' => $tutorial->created_at?->toIso8601String(),
            ],
        ]);
    }

    // Artisan : publier un tutoriel vidéo (fichier vidéo + vignette)
    public function store(Request $request)
    {
        $user = $request->user();
        if ($user->role !== 'artisan') {
            return response()->json(['message' => 'Seuls les artisans peuvent publier un tutoriel.'], 403);
        }
        $artisanProfile = \App\Models\ArtisanProfile::where('user_id', $user->id)->first();
        if (!$this->artisanValidated($artisanProfile)) {
            return response()->json(['message' => 'Votre profil doit être validé avant de publier un tutoriel.'], 403);
        }

        // upload_max_filesize/post_max_size PHP trop bas → $_FILES vide et pas d'erreur Laravel utile
        if (!$request->hasFile('video') && (int) $request->server('CONTENT_LENGTH', 0) > 0) {
            return response()->json(['message' => "La vidéo n'a pas pu être reçue (fichier trop volumineux pour le serveur). Réduisez la taille ou contactez l'administrateur."], 422);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'min:6', 'max:180'],
            'description' => ['required', 'string', 'min:20', 'max:3000'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'price' => ['required', 'integer', 'min:100', 'max:1000000'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'video' => ['required', 'file', 'mimetypes:video/mp4,video/webm,video/quicktime,video/x-matroska', 'max:153600'], // 150 Mo max
        ]);

        $dir = 'tutorials/'.$user->id;
        // Vidéo sur disque privé (accès uniquement via URL signée) ; vignette publique pour le catalogue
        $videoPath = $request->file('video')->store($dir, 'local');
        $thumbPath = $request->hasFile('thumbnail') ? $request->file('thumbnail')->store($dir.'/thumbs', 'public') : null;

        $tutorial = Tutorial::create([
            'artisan_id' => $user->id,
            'category_id' => $data['category_id'] ?? null,
            'title' => $data['title'],
            'description' => $data['description'],
            'video_path' => $videoPath,
            'thumbnail_path' => $thumbPath,
            'price' => $data['price'],
        ]);
        $tutorial->forceFill(['status' => 'draft', 'purchase_count' => 0, 'rating' => 0])->save();

        return response()->json(['message' => 'Tutoriel soumis pour validation.', 'tutorial_id' => $tutorial->id], 201);
    }

    // Client : mes achats
    public function purchases(Request $request)
    {
        $user = $request->user();
        $owned = \App\Models\TutorialPurchase::with(['tutorial' => fn ($q) => $q->with(['author:id,first_name,last_name,avatar', 'category:id,name'])])->where('user_id', $user->id)->where('status', 'completed')->latest('paid_at')->get();

        return response()->json([
            'purchases' => collect($owned)->map(fn ($p) => [
                'id' => $p->tutorial->id,
                'title' => $p->tutorial->title,
                'thumbnail' => $p->tutorial->thumbnail_path ? Storage::disk('public')->url($p->tutorial->thumbnail_path) : null,
                'author' => $p->tutorial->author ? ['first_name' => $p->tutorial->author->first_name, 'last_name' => $p->tutorial->author->last_name] : null,
                'category' => $p->tutorial->category ? ['name' => $p->tutorial->category->name] : null,
                'paid_at' => $p->paid_at?->toIso8601String(),
            ]),
        ]);
    }

    // Artisan : lister mes tutoriels
    public function mine(Request $request)
    {
        $user = $request->user();
        $rows = Tutorial::with('category:id,name')->where('artisan_id', $user->id)->latest()->get();

        return response()->json([
            'tutorials' => collect($rows)->map(fn ($t) => [
                'id' => $t->id,
                'title' => $t->title,
                'price' => $t->price,
                'status' => $t->status,
                'purchase_count' => $t->purchase_count,
                'rejection_reason' => $t->rejection_reason,
                'category' => $t->category ? ['name' => $t->category->name] : null,
                'thumbnail' => $this->thumbnailUrl($t->thumbnail_path),
                'video_url' => $this->videoUrl($t),
            ]),
        ]);
    }

    // Artisan : supprimer son tutoriel (pas les achats déjà réalisés)
    public function destroy(Request $request, Tutorial $tutorial)
    {
        $user = $request->user();
        abort_unless($user->role === 'artisan' && $tutorial->artisan_id === $user->id, 403);
        if ($tutorial->video_path) {
            Storage::disk('local')->delete($tutorial->video_path);
            Storage::disk('public')->delete($tutorial->video_path); // compatibilité anciens fichiers
        }
        if ($tutorial->thumbnail_path) {
            Storage::disk('public')->delete($tutorial->thumbnail_path);
        }
        $tutorial->delete();

        return response()->json(['message' => 'Tutoriel supprimé.']);
    }

    // Achat d'un tutoriel payant (Kind=tutorial, géré par /payments/webhook)
    public function purchase(Request $request, Tutorial $tutorial)
    {
        $user = $request->user();
        abort_if(!$user, 403);
        if ($tutorial->status !== 'published') {
            return response()->json(['message' => 'Tutoriel non disponible.'], 422);
        }
        if ($tutorial->price === 0) {
            // Gratuit : enregistré directement
            $purchase = TutorialPurchase::updateOrCreate(
                ['user_id' => $user->id, 'tutorial_id' => $tutorial->id],
                ['status' => 'completed', 'amount' => 0, 'paid_at' => now(), 'platform_fee' => 0, 'artisan_amount' => 0, 'payment_reference' => 'free-'.$tutorial->id.'-'.$user->id]
            );
            if ($purchase->wasRecentlyCreated || $purchase->wasChanged('status')) {
                $tutorial->increment('purchase_count');
            }
            return response()->json(['message' => 'Tutoriel gratuit ajouté à vos achats.', 'unlocked' => true]);
        }
        if (TutorialPurchase::where('user_id', $user->id)->where('tutorial_id', $tutorial->id)->where('status', 'completed')->exists()) {
            return response()->json(['message' => 'Vous avez déjà acheté ce tutoriel.', 'unlocked' => true]);
        }

        $reference = 'DESBY-TUTO-' . strtoupper(\Illuminate\Support\Str::random(20));
        $fee = (int) round($tutorial->price * 0.20); // 20 % plateforme
        $artisanAmount = $tutorial->price - $fee;

        $paymentData = app(\App\Services\GeniusPayService::class)->initiatePayment([
            'amount' => $tutorial->price,
            'description' => 'Tutoriel Desby — ' . $tutorial->title,
            'currency' => 'XOF',
        ]);

        if (!$paymentData || !isset($paymentData['data']['checkout_url'])) {
            return response()->json(['message' => 'La passerelle de paiement est indisponible.', 'error' => 'gateway_unreachable'], 503);
        }

        $transaction = \App\Models\PaymentTransaction::create([
            'user_id' => $user->id,
            'tutorial_id' => $tutorial->id,
            'subscription_plan' => null,
            'kind' => 'tutorial',
            'amount' => $tutorial->price,
            'reference' => $reference,
            'status' => 'pending',
            'payment_id' => $paymentData['data']['payment_id'] ?? null,
        ]);

        TutorialPurchase::updateOrCreate(
            ['user_id' => $user->id, 'tutorial_id' => $tutorial->id],
            ['status' => 'pending', 'amount' => $tutorial->price, 'platform_fee' => $fee, 'artisan_amount' => $artisanAmount, 'payment_reference' => $reference, 'transaction_id' => $transaction->id]
        );

        return response()->json([
            'checkout_url' => $paymentData['data']['checkout_url'],
            'reference' => $reference,
            'amount' => $tutorial->price,
        ]);
    }

    // Admin : liste des tutoriels soumis (tous statuts)
    public function adminIndex(Request $request)
    {
        $q = Tutorial::with(['author:id,first_name,last_name,email,phone,avatar', 'category:id,name'])
            ->orderByRaw("CASE WHEN status = 'draft' THEN 0 WHEN status = 'rejected' THEN 1 ELSE 2 END")
            ->orderByDesc('id');

        if ($request->filled('status')) {
            $q->where('status', $request->string('status'));
        }

        $rows = $q->paginate($request->integer('per_page', 20));

        return response()->json([
            'tutorials' => collect($rows->items())->map(fn ($t) => [
                'id' => $t->id,
                'title' => $t->title,
                'description' => $t->description,
                'price' => $t->price,
                'status' => $t->status,
                'rejection_reason' => $t->rejection_reason,
                'purchase_count' => $t->purchase_count,
                'video_url' => $t->video_path ? $this->videoUrl($t) : null,
                'thumbnail' => $this->thumbnailUrl($t->thumbnail_path),
                'category' => $t->category ? ['name' => $t->category->name] : null,
                'author' => $t->author ? [
                    'id' => $t->author->id,
                    'first_name' => $t->author->first_name,
                    'last_name' => $t->author->last_name,
                    'email' => $t->author->email,
                    'phone' => $t->author->phone,
                ] : null,
                'created_at' => $t->created_at?->toIso8601String(),
            ]),
            'pagination' => ['current_page' => $rows->currentPage(), 'last_page' => $rows->lastPage(), 'total' => $rows->total()],
            'counts' => [
                'draft' => Tutorial::where('status', 'draft')->count(),
                'published' => Tutorial::where('status', 'published')->count(),
                'rejected' => Tutorial::where('status', 'rejected')->count(),
            ],
        ]);
    }

    // Admin : publier un tutoriel
    public function adminApprove(Request $request, Tutorial $tutorial)
    {
        $tutorial->update(['status' => 'published', 'rejection_reason' => null]);
        return response()->json(['message' => 'Tutoriel publié.', 'tutorial' => ['id' => $tutorial->id, 'status' => $tutorial->status]]);
    }

    // Admin : refuser un tutoriel
    public function adminReject(Request $request, Tutorial $tutorial)
    {
        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);
        $tutorial->update(['status' => 'rejected', 'rejection_reason' => $data['reason'] ?? 'Non conforme aux règles de publication.']);
        return response()->json(['message' => 'Tutoriel refusé.', 'tutorial' => ['id' => $tutorial->id, 'status' => $tutorial->status]]);
    }
}
