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

// Catalogue public de tutoriels vidéo publiés par des artisans vérifiés.
class TutorialController extends Controller
{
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
                'thumbnail' => $t->thumbnail_path ? Storage::disk('public')->url($t->thumbnail_path) : null,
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
        $user = $request->user();
        $owned = $tutorial->price === 0
            || TutorialPurchase::where('tutorial_id', $tutorial->id)->where('user_id', $user?->id)->where('status', 'completed')->exists();

        $canPublish = $tutorial->status === 'published';
        if (!$canPublish && $tutorial->artisan_id !== $user?->id && $user?->role !== 'admin') {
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
                'category' => $tutorial->category ? ['id' => $tutorial->category->id, 'name' => $tutorial->category->name] : null,
                'author' => ['first_name' => $tutorial->author?->first_name, 'last_name' => $tutorial->author?->last_name, 'avatar' => $tutorial->author?->avatar],
                'owned' => $owned,
                'thumbnail' => $tutorial->thumbnail_path ? Storage::disk('public')->url($tutorial->thumbnail_path) : null,
                'video_url' => $owned ? Storage::disk('public')->url($tutorial->video_path) : null,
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
        if (!$artisanProfile || !$artisanProfile->is_approved) {
            return response()->json(['message' => 'Votre profil doit être validé avant de publier.'], 403);
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'min:6', 'max:180'],
            'description' => ['required', 'string', 'min:20', 'max:3000'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'price' => ['required', 'integer', 'min:100', 'max:1000000'],
            'thumbnail' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'video' => ['required', 'file', 'mimes:mp4,webm,mov', 'max:153600'], // 150 Mo max
        ]);

        $dir = 'tutorials/'.$user->id;
        $videoPath = $request->file('video')->store($dir, 'public');
        $thumbPath = $request->hasFile('thumbnail') ? $request->file('thumbnail')->store($dir.'/thumbs', 'public') : null;

        $tutorial = Tutorial::create([
            'artisan_id' => $user->id,
            'category_id' => $data['category_id'] ?? null,
            'title' => $data['title'],
            'description' => $data['description'],
            'video_path' => $videoPath,
            'thumbnail_path' => $thumbPath,
            'price' => $data['price'],
            'status' => 'draft', // validation admin obligatoire avant publication
        ]);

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
                'thumbnail' => $t->thumbnail_path ? Storage::disk('public')->url($t->thumbnail_path) : null,
            ]),
        ]);
    }

    // Artisan : supprimer son tutoriel (pas les achats déjà réalisés)
    public function destroy(Request $request, Tutorial $tutorial)
    {
        $user = $request->user();
        abort_unless($user->role === 'artisan' && $tutorial->artisan_id === $user->id, 403);
        if ($tutorial->video_path) {
            Storage::disk('public')->delete($tutorial->video_path);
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
            TutorialPurchase::updateOrCreate(
                ['user_id' => $user->id, 'tutorial_id' => $tutorial->id],
                ['status' => 'completed', 'amount' => 0, 'paid_at' => now(), 'platform_fee' => 0, 'artisan_amount' => 0, 'payment_reference' => 'free-'.$tutorial->id.'-'.$user->id]
            );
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
}
