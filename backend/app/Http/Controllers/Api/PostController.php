<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

// Fil d'actu des techniciens : publications liées aux réalisations, likes, un post par action utilisateur
class PostController extends Controller
{
    // Fil paginé (visible uniquement des comptes connectés)
    public function index(Request $request)
    {
        $viewer = $request->user();
        $page = max(1, (int) $request->input('page', 1));
        $perPage = 12;

        $posts = Post::with('user:id,first_name,last_name,avatar,city')
            ->withCount('likes')
            ->latest()
            ->forPage($page, $perPage)
            ->get();

        $likedIds = Post::whereIn('id', $posts->pluck('id'))->whereHas('likes', fn ($q) => $q->where('user_id', $viewer->id))->pluck('id');
        $artists = \App\Models\ArtisanProfile::whereIn('user_id', $posts->pluck('user_id'))
            ->with('categories:id,name')
            ->get(['user_id', 'is_approved', 'views_count'])
            ->keyBy('user_id');

        return response()->json([
            'posts' => $posts->map(fn ($p) => [
                'id' => $p->id,
                'content' => $p->content,
                'photo' => $p->photo,
                'created_at' => $p->created_at->toISOString(),
                'likes' => (int) $p->likes_count,
                'liked' => $likedIds->contains($p->id),
                'can_delete' => $viewer->role === 'admin' || (int) $p->user_id === (int) $viewer->id,
                'artisan' => [
                    'id' => $p->user?->id,
                    'first_name' => $p->user?->first_name,
                    'last_name' => $p->user?->last_name,
                    'avatar' => $p->user?->avatar,
                    'city' => $p->user?->city,
                    'category' => $artists->get($p->user_id)?->categories->first()?->name,
                ],
            ]),
            'has_more' => $posts->count() === $perPage,
            'page' => $page,
        ]);
    }

    // Le technicien publie une réalisation (profil approuvé exigé)
    public function store(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'artisan') {
            return response()->json(['message' => 'Seuls les techniciens peuvent publier.'], 403);
        }
        if (!optional($user->artisanProfile)->is_approved) {
            return response()->json(['message' => 'Votre profil doit être validé pour publier.'], 403);
        }

        $data = $request->validate([
            'content' => ['required', 'string', 'min:3', 'max:2000'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:3072'],
        ]);

        $path = null;
        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('posts', 'public');
        }

        $post = Post::create(['user_id' => $user->id, 'content' => $data['content'], 'photo' => $path ? Storage::disk('public')->url($path) : null]);

        return response()->json(['message' => 'Publié sur le fil.', 'post_id' => $post->id], 201);
    }

    // J'aime / je n'aime plus
    public function like(Request $request, Post $post)
    {
        $liked = $post->likes()->where('user_id', $request->user()->id)->exists();
        if ($liked) {
            $post->likes()->where('user_id', $request->user()->id)->delete();

            return response()->json(['liked' => false, 'likes' => $post->likes()->count()]);
        }
        $post->likes()->create(['user_id' => $request->user()->id]);

        return response()->json(['liked' => true, 'likes' => $post->likes()->count()]);
    }

    public function destroy(Request $request, Post $post)
    {
        $user = $request->user();
        if ($user->role !== 'admin' && (int) $post->user_id !== (int) $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }
        // Nettoyer la photo associée si stockée en local
        if ($post->photo) {
            $path = parse_url($post->photo, PHP_URL_PATH);
            if (is_string($path) && str_contains($path, '/storage/')) {
                $rel = preg_replace('#^/storage/#', '', $path);
                Storage::disk('public')->delete($rel);
            }
        }
        $post->delete();

        return response()->json(['message' => 'Publication supprimée.']);
    }
}
