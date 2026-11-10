<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ForumCategory;
use App\Models\ForumThread;
use App\Models\ForumReply;
use App\Models\ForumReaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

// Forum techniciens — libre pour tous, ouvert aux 3 plans (free/premium/pro)
class ForumController extends Controller
{
    // Toutes les catégories (avec nombre de sujets)
    public function categories()
    {
        $cats = ForumCategory::withCount('threads')->orderBy('sort_order')->get();
        return response()->json([
            'categories' => $cats->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
                'description' => $c->description,
                'threads_count' => (int) $c->threads_count,
            ]),
        ]);
    }

    // Lister les sujets (filtrer: catégorie, recherche)
    public function index(Request $request)
    {
        $viewer = $request->user();
        abort_if($viewer->role !== 'artisan' && $viewer->role !== 'admin', 403, 'Réservé aux techniciens.');

        $q = ForumThread::with(['user:id,first_name,last_name,avatar,city', 'category:id,name,slug'])
            ->withCount('replies', 'reactions')
            ->orderByDesc('pinned')
            ->orderByDesc('created_at');

        if ($request->filled('category_id')) {
            $q->where('category_id', $request->integer('category_id'));
        }
        if ($request->filled('q')) {
            $search = $request->string('q');
            $q->where(fn ($sub) => $sub->where('title', 'like', "%{$search}%")->orWhere('body', 'like', "%{$search}%"));
        }

        $perPage = 15;
        $p = $q->paginate($perPage);

        $likedIds = collect();
        if ($p->getCollection()->isNotEmpty()) {
            $likedIds = ForumReaction::where('user_id', $viewer->id)
                ->where('reactable_type', 'thread')
                ->whereIn('reactable_id', $p->getCollection()->pluck('id'))
                ->pluck('reactable_id');
        }

        return response()->json([
            'threads' => $p->getCollection()->map(fn ($t) => [
                'id' => $t->id,
                'title' => $t->title,
                'body' => $t->body,
                'photo' => $t->photo,
                'pinned' => (bool) $t->pinned,
                'locked' => (bool) $t->locked,
                'is_reported' => (bool) $t->is_reported,
                'report_reason' => $t->report_reason,
                'views' => (int) $t->views,
                'reply_count' => (int) $t->replies_count,
                'like_count' => (int) $t->reactions_count,
                'liked' => $likedIds->contains($t->id),
                'can_delete' => $viewer->role === 'admin' || (int) $t->user_id === (int) $viewer->id,
                'can_pin' => $viewer->role === 'admin',
                'can_lock' => $viewer->role === 'admin',
                'created_at' => $t->created_at->toISOString(),
                'category' => $t->category ? ['id' => $t->category->id, 'name' => $t->category->name, 'slug' => $t->category->slug] : null,
                'artisan' => $t->user ? [
                    'id' => $t->user->id,
                    'first_name' => $t->user->first_name,
                    'last_name' => $t->user->last_name,
                    'avatar' => $t->user->avatar,
                    'city' => $t->user->city,
                ] : null,
            ]),
            'pagination' => [
                'current_page' => $p->currentPage(),
                'last_page' => $p->lastPage(),
                'total' => $p->total(),
            ],
        ]);
    }

    // Détail d'un sujet (compteur de vues ++)
    public function show(Request $request, ForumThread $thread)
    {
        $viewer = $request->user();
        abort_if($viewer->role !== 'artisan' && $viewer->role !== 'admin', 403);

        // Incrémenter les vues uniquement au premier affichage par utilisateur/IP
        $cacheKey = "forum-view:{$thread->id}:" . ($viewer ? 'u' . $viewer->id : 'ip' . $request->ip());
        if (\Cache::add($cacheKey, 1, 3600)) {
            $thread->increment('views');
        }

        $thread->load(['user:id,first_name,last_name,avatar,city', 'category:id,name,slug', 'replies.user:id,first_name,last_name,avatar,city']);
        $thread->loadCount('reactions');

        $replies = $thread->replies->map(function ($r) {
            $r->loadCount('reactions');
            $r->load('user:id,first_name,last_name,avatar,city');
            return [
                'id' => $r->id,
                'body' => $r->body,
                'photo' => $r->photo,
                'like_count' => (int) $r->reactions_count,
                'liked' => false,
                'can_delete' => (int) $r->user_id === (int) auth()->id() || auth()->user()->role === 'admin',
                'created_at' => $r->created_at->toISOString(),
                'artisan' => $r->user ? ['id' => $r->user->id, 'first_name' => $r->user->first_name, 'last_name' => $r->user->last_name, 'avatar' => $r->user->avatar, 'city' => $r->user->city] : null,
            ];
        });

        // Likes de l'utilisateur courant sur les réponses
        if ($replies->isNotEmpty()) {
            $likedIds = ForumReaction::where('user_id', $viewer->id)
                ->where('reactable_type', 'reply')
                ->whereIn('reactable_id', $replies->pluck('id'))
                ->pluck('reactable_id');
            $replies = $replies->map(fn ($r) => array_merge($r, ['liked' => $likedIds->contains($r['id'])]));
        }

        $likedThread = ForumReaction::where('user_id', $viewer->id)->where('reactable_type', 'thread')->where('reactable_id', $thread->id)->exists();

        return response()->json([
            'thread' => [
                'id' => $thread->id,
                'title' => $thread->title,
                'body' => $thread->body,
                'photo' => $thread->photo,
                'pinned' => (bool) $thread->pinned,
                'locked' => (bool) $thread->locked,
                'is_reported' => (bool) $thread->is_reported,
                'report_reason' => $thread->report_reason,
                'views' => (int) $thread->views,
                'like_count' => (int) $thread->reactions_count,
                'liked' => $likedThread,
                'can_delete' => $viewer->role === 'admin' || (int) $thread->user_id === (int) $viewer->id,
                'can_pin' => $viewer->role === 'admin',
                'can_lock' => $viewer->role === 'admin',
                'created_at' => $thread->created_at->toISOString(),
                'category' => $thread->category ? ['id' => $thread->category->id, 'name' => $thread->category->name, 'slug' => $thread->category->slug] : null,
                'artisan' => $thread->user ? ['id' => $thread->user->id, 'first_name' => $thread->user->first_name, 'last_name' => $thread->user->last_name, 'avatar' => $thread->user->avatar, 'city' => $thread->user->city] : null,
            ],
            'replies' => $replies,
        ]);
    }

    // Créer un sujet (technicien approuvé obligatoire)
    public function store(Request $request)
    {
        $user = $request->user();
        abort_if(!$user || $user->role !== 'artisan', 403, 'Réservé aux techniciens.');

        if (!$this->artisanValidated($user)) {
            return response()->json(['message' => 'Votre profil doit être validé pour participer au forum.'], 403);
        }

        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:forum_categories,id'],
            'title' => ['required', 'string', 'min:4', 'max:180'],
            'body' => ['required', 'string', 'min:10', 'max:4000'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:3072'],
        ]);

        $path = null;
        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('forum', 'public');
        }

        $thread = ForumThread::create([
            'category_id' => $data['category_id'],
            'user_id' => $user->id,
            'title' => $data['title'],
            'body' => $data['body'],
            'photo' => $path ? Storage::disk('public')->url($path) : null,
        ]);

        return response()->json(['message' => 'Discussion créée.', 'id' => $thread->id], 201);
    }

    // Répondre à un sujet
    public function reply(Request $request, ForumThread $thread)
    {
        if ($thread->locked) {
            return response()->json(['message' => 'Cette discussion est verrouillée.'], 403);
        }

        $user = $request->user();
        abort_if(!$user || $user->role !== 'artisan', 403, 'Réservé aux techniciens.');

        if (!$this->artisanValidated($user)) {
            return response()->json(['message' => 'Votre profil doit être validé pour répondre.'], 403);
        }

        $data = $request->validate([
            'body' => ['required', 'string', 'min:2', 'max:3000'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:3072'],
        ]);

        $path = null;
        if ($request->hasFile('photo')) {
            $path = $request->file('photo')->store('forum/replies', 'public');
        }

        $reply = ForumReply::create([
            'thread_id' => $thread->id,
            'user_id' => $user->id,
            'body' => $data['body'],
            'photo' => $path ? Storage::disk('public')->url($path) : null,
        ]);

        // L'auteur du sujet est notifié d'une nouvelle réponse (jamais à lui-même)
        if ((int) $thread->user_id !== (int) $user->id) {
            try {
                \App\Services\Notifier::send(
                    $thread->user,
                    'forum.reply',
                    'Nouvelle réponse à votre sujet',
                    $user->first_name . ' réagit à « ' . \Str::limit($thread->title, 70) . ' ».',
                    '/artisan/dashboard/forum'
                );
            } catch (\Throwable $e) {
                \Log::warning('Notification forum.reply non envoyée: ' . $e->getMessage());
            }
        }

        return response()->json(['message' => 'Réponse ajoutée.', 'id' => $reply->id], 201);
    }

    // Like / Unlike thread ou reply
    public function react(Request $request)
    {
        $user = $request->user();
        abort_if(!$user || $user->role !== 'artisan', 403);

        $data = $request->validate([
            'type' => ['required', 'in:thread,reply'],
            'id' => ['required', 'integer'],
        ]);

        $model = $data['type'] === 'thread'
            ? ForumThread::findOrFail($data['id'])
            : ForumReply::findOrFail($data['id']);

        $existing = ForumReaction::where('user_id', $user->id)
            ->where('reactable_type', $data['type'])
            ->where('reactable_id', $model->id)
            ->first();

        if ($existing) {
            $existing->delete();
            return response()->json(['liked' => false, 'count' => $model->reactions()->count()]);
        }

        $reaction = ForumReaction::create([
            'user_id' => $user->id,
            'reactable_type' => $data['type'],
            'reactable_id' => $model->id,
        ]);

        return response()->json(['liked' => true, 'count' => $model->reactions()->count()]);
    }

    // Supprimer un sujet (auteur ou admin) — cascade sur réponses & réactions
    public function destroyThread(Request $request, ForumThread $thread)
    {
        $user = $request->user();
        if ($user->role !== 'admin' && (int) $thread->user_id !== (int) $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        $replyIds = ForumReply::where('thread_id', $thread->id)->pluck('id');
        ForumReply::where('thread_id', $thread->id)->delete();
        ForumReaction::where('reactable_type', 'thread')->where('reactable_id', $thread->id)->delete();
        if ($replyIds->isNotEmpty()) {
            ForumReaction::where('reactable_type', 'reply')->whereIn('reactable_id', $replyIds)->delete();
        }
        $thread->delete();

        return response()->json(['message' => 'Discussion supprimée.']);
    }

    // Supprimer une réponse (auteur ou admin)
    public function destroyReply(Request $request, ForumReply $reply)
    {
        $user = $request->user();
        if ($user->role !== 'admin' && (int) $reply->user_id !== (int) $user->id) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        ForumReaction::where('reactable_type', 'reply')->where('reactable_id', $reply->id)->delete();
        $reply->delete();

        return response()->json(['message' => 'Réponse supprimée.']);
    }

    // Admin : épingler / désépingler
    public function togglePin(Request $request, ForumThread $thread)
    {
        abort_if($request->user()->role !== 'admin', 403);
        $thread->update(['pinned' => !$thread->pinned]);
        return response()->json(['message' => $thread->pinned ? 'Discussion épinglée.' : 'Dépinglée.', 'pinned' => (bool) $thread->pinned]);
    }

    // Admin : verrouiller / déverrouiller
    public function toggleLock(Request $request, ForumThread $thread)
    {
        abort_if($request->user()->role !== 'admin', 403);
        $thread->update(['locked' => !$thread->locked]);
        return response()->json(['message' => $thread->locked ? 'Discussion verrouillée.' : 'Déverrouillée.', 'locked' => (bool) $thread->locked]);
    }

    // Signaler un sujet au support (modération)
    public function report(Request $request, ForumThread $thread)
    {
        $user = $request->user();
        abort_if(!$user || !in_array($user->role, ['artisan', 'admin'], true), 403);

        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);

        $thread->forceFill(['is_reported' => true, 'report_reason' => $data['reason']])->save();

        foreach (\App\Models\User::where('role', 'admin')->get() as $admin) {
            \App\Services\Notifier::send($admin, 'forum.report', 'Sujet signalé', 'Le sujet « ' . \Str::limit($thread->title, 70) . ' » a été signalé : ' . $data['reason'], '/admin/dashboard/forum');
        }

        return response()->json(['message' => "Sujet signalé. L'équipe Desby va l'examiner."]);
    }

    // Modifier un sujet (auteur ou admin)
    public function update(Request $request, ForumThread $thread)
    {
        $user = $request->user();
        $isAuthor = (int) $thread->user_id === (int) $user?->id;
        $isAdmin = $user && $user->role === 'admin';
        abort_if(!$isAuthor && !$isAdmin, 403, 'Seul l\'auteur ou un administrateur peut modifier ce sujet.');

        $data = $request->validate([
            'title' => ['required', 'string', 'min:4', 'max:180'],
            'body' => ['required', 'string', 'min:10', 'max:4000'],
        ]);

        $thread->update(['title' => $data['title'], 'body' => $data['body']]);

        return response()->json(['message' => 'Sujet modifié.']);
    }
}
