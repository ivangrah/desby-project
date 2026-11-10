<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ArtisanProfile;
use App\Models\Booking;
use App\Models\Category;
use App\Models\Review;
use App\Services\Notifier;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    // 1. Liste des artisans en attente d'approbation
    public function getPendingArtisans()
    {
        $pending = ArtisanProfile::where('verification_status', 'pending')
            ->with(['user', 'categories'])
            ->get();

        return response()->json([
            'artisans' => $pending
        ]);
    }

    // Approbation d'un artisan
    public function approveArtisan($id)
    {
        $profile = ArtisanProfile::findOrFail($id);

        $profile->forceFill([
            'is_approved' => true,
            'verification_status' => 'verified',
            'approved_at' => now(),
        ])->save();
        $profile->user?->forceFill(['is_verified' => true])->save();
        Notifier::send($profile->user, 'artisan.approved', 'Profil approuvé 🎉', 'Votre profil est maintenant visible par les clients.', '/artisan/dashboard');

        return response()->json([
            'message' => 'L\'artisan a été approuvé avec succès.',
            'artisan' => $profile->load('user')
        ]);
    }

    // Rejet d'un artisan
    public function rejectArtisan($id)
    {
        $profile = ArtisanProfile::findOrFail($id);

        $profile->forceFill([
            'is_approved' => false,
            'verification_status' => 'rejected'
        ])->save();
        $profile->user?->forceFill(['is_verified' => false])->save();
        Notifier::send($profile->user, 'artisan.rejected', 'Profil refusé', "Votre dossier n'a pas été validé. Complétez votre profil puis contactez le support.", '/artisan/dashboard/profile');

        return response()->json([
            'message' => 'L\'artisan a été rejeté.',
            'artisan' => $profile->load('user')
        ]);
    }

    // Statistiques globales
    public function stats()
    {
        $paid = \App\Models\PaymentTransaction::where('status', 'completed');
        $prices = \App\Models\Plan::pluck('price', 'code');

        // 6 derniers mois : inscriptions, réservations, revenus
        $months = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = now()->subMonths($i);
            $range = [$m->copy()->startOfMonth(), $m->copy()->endOfMonth()];
            $months[] = [
                'label' => $m->translatedFormat('M'),
                'users' => User::whereBetween('created_at', $range)->count(),
                'bookings' => Booking::whereBetween('created_at', $range)->count(),
                'revenue' => (int) (clone $paid)->whereBetween('created_at', $range)->sum('amount'),
            ];
        }

        return response()->json([
            'clients' => User::where('role', 'client')->count(),
            'artisans_approved' => ArtisanProfile::where('is_approved', true)->count(),
            'artisans_pending' => ArtisanProfile::where('verification_status', 'pending')->count(),
            'bookings' => Booking::count(),
            'users_total' => User::count(),
            'suspended' => User::whereNotNull('suspended_at')->count(),
            'reported_reviews' => Review::where('is_reported', true)->count(),
            'kyc_pending' => \App\Models\KycDocument::where('status', 'pending')->count(),
            'kyc_rejected' => \App\Models\KycDocument::where('status', 'rejected')->count(),
            'revenue_month' => (int) (clone $paid)->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()])->sum('amount'),
            'revenue_total' => (int) (clone $paid)->sum('amount'),
            'mrr' => (int) \App\Models\Subscription::where('status', 'active')->where('plan', '!=', 'free')->where('expires_at', '>', now())->pluck('plan')->sum(fn ($c) => $prices[$c] ?? 0),
            'plans' => \App\Models\Plan::where('price', '>', 0)->orderBy('audience')->orderBy('sort_order')->get(['code', 'name', 'audience'])->map(fn ($p) => [
                'name' => $p->name . ($p->audience === 'client' ? ' (client)' : ' (artisan)'), 'count' => \App\Models\Subscription::where('plan', $p->code)->where('status', 'active')->count(),
            ]),
            'monthly' => $months,
            // Indicateurs de progression (cercles animés de l'onglet Vue d'ensemble)
            'terminee' => Booking::where('status', 'terminee')->count(),
            'without_cancel' => Booking::where('status', '!=', 'annulee')->count(),
            'kyc_approved' => \App\Models\KycDocument::where('status', 'approved')->count(),
            'avg_rating' => round((float) Review::avg('rating'), 2),
            'gmv_total' => (int) (clone $paid)->sum('amount'),
            'paid_subs_total' => \App\Models\Subscription::where('status', 'active')->where('plan', '!=', 'free')->where('expires_at', '>', now())->count(),
            'churned_30d' => \App\Models\Subscription::whereNotNull('cancelled_at')->where('cancelled_at', '>=', now()->subDays(30))->count(),
            'recent_users' => User::latest()->limit(5)->get(['id', 'first_name', 'last_name', 'role', 'created_at', 'avatar']),
        ]);
    }

    // 2. Liste de tous les utilisateurs (clients, artisans, admins)
    public function getUsers(Request $request)
    {
        $query = User::query();

        if ($request->has('role') && $request->role !== '') {
            $query->where('role', $request->role);
        }

        if ($request->has('search') && $request->search !== '') {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('first_name', 'like', '%' . $search . '%')
                  ->orWhere('last_name', 'like', '%' . $search . '%')
                  ->orWhere('email', 'like', '%' . $search . '%')
                  ->orWhere('phone', 'like', '%' . $search . '%');
            });
        }

        $users = $query->with('subscription')->orderBy('created_at', 'desc')->paginate(15);

        return response()->json([
            'users' => $users
        ]);
    }

    // 3. Liste de toutes les réservations
    public function getBookings(Request $request)
    {
        $query = Booking::with(['client', 'artisan', 'category']);

        if ($request->has('status') && $request->status !== '') {
            $query->where('status', $request->status);
        }

        // Filtre escrow / litiges pour la page « Garantie Satisfait ou Refait »
        if ($request->has('escrow_status') && $request->escrow_status !== '') {
            $query->where('escrow_status', $request->escrow_status);
        }

        $bookings = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json([
            'bookings' => $bookings
        ]);
    }

    // 4. Gestion des catégories
    public function storeCategory(Request $request)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name'],
            'icon' => ['required', 'string'],
            'description' => ['nullable', 'string'],
        ]);

        $category = Category::create([
            'name' => $request->name,
            'slug' => Str::slug($request->name),
            'icon' => $request->icon,
            'description' => $request->description,
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'Catégorie créée avec succès.',
            'category' => $category
        ], 201);
    }

    public function updateCategory(Request $request, Category $category)
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name,' . $category->id],
            'icon' => ['required', 'string'],
            'description' => ['nullable', 'string'],
            'is_active' => ['required', 'boolean'],
        ]);

        $category->update([
            'name' => $request->name,
            'slug' => Str::slug($request->name),
            'icon' => $request->icon,
            'description' => $request->description,
            'is_active' => $request->is_active,
        ]);

        return response()->json([
            'message' => 'Catégorie mise à jour avec succès.',
            'category' => $category
        ]);
    }

    public function deleteCategory(Category $category)
    {
        // Suppression définie : les réservations et portfolios liés gardent leur catégorie à null,
        // le pivot artisan/catégorie est supprimé en cascade.
        $category->delete();

        return response()->json([
            'message' => 'Catégorie supprimée définitivement.',
        ]);
    }


    // Modération des sujets forum signalés : liste (signalés d'abord), classer / supprimer
    public function getForumReports(Request $request)
    {
        $query = \App\Models\ForumThread::with(['user:id,first_name,last_name,avatar,role', 'category:id,name'])
            ->withCount('replies', 'reactions');

        if ($request->boolean('reported')) {
            $query->where('is_reported', true);
        }

        return response()->json([
            'threads' => $query->orderByDesc('is_reported')->latest()->paginate(15),
        ]);
    }

    public function moderateForumReport(Request $request, \App\Models\ForumThread $thread)
    {
        $data = $request->validate(['action' => ['required', 'in:dismiss,delete']]);

        if ($data['action'] === 'delete') {
            \App\Models\ForumReply::where('thread_id', $thread->id)->delete();
            \App\Models\ForumReaction::where('reactable_type', 'thread')->where('reactable_id', $thread->id)->delete();
            \App\Models\ForumReaction::where('reactable_type', 'reply')->whereIn('reactable_id', \App\Models\ForumReply::where('thread_id', $thread->id)->pluck('id'))->delete();
            $thread->delete();
        } else {
            $thread->forceFill(['is_reported' => false, 'report_reason' => null])->save();
        }

        return response()->json(['message' => $data['action'] === 'delete' ? 'Sujet supprimé.' : 'Signalement classé sans suite.']);
    }

    // Modération des avis : liste (signalés d'abord), masquer / rétablir / classer sans suite
    public function getReviews(Request $request)
    {
        $query = Review::with(['client', 'artisan']);
        if ($request->boolean('reported')) {
            $query->where('is_reported', true);
        }

        return response()->json([
            'reviews' => $query->orderByDesc('is_reported')->latest()->paginate(15),
        ]);
    }

    public function moderateReview(Request $request, Review $review)
    {
        $data = $request->validate(['action' => ['required', 'in:hide,show,dismiss']]);

        match ($data['action']) {
            'hide' => $review->update(['is_visible' => false, 'is_reported' => false]),
            'show' => $review->update(['is_visible' => true]),
            'dismiss' => $review->update(['is_reported' => false, 'report_reason' => null]),
        };

        // Recalcul de la note de l'artisan sur les avis visibles
        $profile = $review->artisan?->artisanProfile;
        if ($profile) {
            $visible = Review::where('artisan_id', $review->artisan_id)->where('is_visible', true);
            $profile->forceFill([
                'total_reviews' => (clone $visible)->count(),
                'average_rating' => round((clone $visible)->avg('rating') ?? 0, 2),
            ])->save();
        }

        return response()->json(['message' => 'Avis mis à jour.', 'review' => $review->fresh(['client', 'artisan'])]);
    }

    public function allCategories()
    {
        return response()->json(['categories' => Category::withCount('artisans')->orderBy('name')->get()]);
    }
}
