<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Portfolio;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use App\Services\Entitlements;
use App\Support\SafePath;

// Gestion du portfolio par l'artisan connecté (limite selon l'abonnement)
class PortfolioController extends Controller
{
    private const IMAGE_RULES = ['image', 'mimes:jpg,jpeg,png,webp', 'max:4096'];

    private function profile(Request $request)
    {
        $profile = $request->user()->artisanProfile;
        abort_unless($profile, 403, 'Profil artisan introuvable.');
        return $profile;
    }

    private function limit(Request $request): int
    {
        return (int) (Entitlements::limit($request->user(), 'portfolio_limit') ?? 1000);
    }

    // Champs communs création/édition (infos de chantier)
    private function baseRules(): array
    {
        return [
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'client_name' => ['nullable', 'string', 'max:120'],
            'location' => ['nullable', 'string', 'max:120'],
            'year' => ['nullable', 'integer', 'min:1950', 'max:' . (date('Y') + 1)],
            'category_id' => ['nullable', 'exists:categories,id'],
            'is_featured' => ['nullable', 'boolean'],
        ];
    }

    // Une seule réalisation mise en avant par profil
    private function syncFeatured(Portfolio $portfolio, bool $featured): void
    {
        if (!$featured) {
            return;
        }
        Portfolio::where('artisan_profile_id', $portfolio->artisan_profile_id)
            ->where('id', '!=', $portfolio->id)
            ->update(['is_featured' => false]);
    }

    public function index(Request $request)
    {
        $profile = $this->profile($request);
        return response()->json([
            'portfolios' => $profile->portfolios()->with('category')->orderByDesc('is_featured')->latest()->get(),
            'limit' => $this->limit($request),
            'stats' => [
                'total' => $profile->portfolios()->count(),
                'views' => (int) $profile->portfolios()->sum('views_count'),
                'photos' => $profile->portfolios()->get()->sum(fn ($p) => count($p->images ?? [])),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $profile = $this->profile($request);

        $data = $request->validate($this->baseRules() + [
            'images' => ['required', 'array', 'min:1', 'max:6'],
            'images.*' => self::IMAGE_RULES,
        ]);

        if ($profile->portfolios()->count() >= $this->limit($request)) {
            return response()->json([
                'message' => 'Limite de réalisations atteinte pour votre formule. Passez à un plan supérieur pour en ajouter.',
            ], 422);
        }

        $urls = [];
        foreach ($request->file('images') as $file) {
            $urls[] = Storage::disk('public')->url($file->store('portfolios', 'public'));
        }

        $item = $profile->portfolios()->create([
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'client_name' => $data['client_name'] ?? null,
            'location' => $data['location'] ?? null,
            'year' => $data['year'] ?? null,
            'category_id' => $data['category_id'] ?? null,
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'images' => $urls,
        ]);
        $this->syncFeatured($item, $item->is_featured);

        return response()->json(['message' => 'Réalisation ajoutée.', 'portfolio' => $item->fresh('category')], 201);
    }

    // Édition complète : texte, infos de chantier, photos (ajout + suppression individuelle + couverture)
    public function update(Request $request, Portfolio $portfolio)
    {
        abort_unless($portfolio->artisan_profile_id === $this->profile($request)->id, 403, 'Non autorisé.');

        $data = $request->validate($this->baseRules() + [
            'images' => ['nullable', 'array', 'max:6'],
            'images.*' => self::IMAGE_RULES,
            'remove_images' => ['nullable', 'array'],
            'remove_images.*' => ['string'],
            'cover_index' => ['nullable', 'integer', 'min:0'],
        ]);

        $images = array_values(array_filter($portfolio->images ?? [], function ($url) use ($data) {
            return !in_array($url, $data['remove_images'] ?? [], true);
        }));

        $newUrls = [];
        foreach ($request->file('images') ?? [] as $file) {
            $newUrls[] = Storage::disk('public')->url($file->store('portfolios', 'public'));
        }
        $images = array_merge($images, $newUrls);

        if ($images === []) {
            return response()->json(['message' => 'La réalisation doit garder au moins une photo.'], 422);
        }
        if (count($images) > 6) {
            return response()->json(['message' => 'Maximum 6 photos par réalisation.'], 422);
        }

        // Suppression effective des photos retirées — uniquement celles qui
        // appartiennent réellement à cette réalisation (anti suppression arbitraire)
        $ownImages = $portfolio->images ?? [];
        foreach (array_intersect($data['remove_images'] ?? [], $ownImages) as $url) {
            $path = SafePath::storagePathFromUrl((string) $url);
            if ($path !== null && $path !== '') {
                Storage::disk('public')->delete($path);
            }
        }

        // Photo de couverture : on la place en tête
        if (isset($data['cover_index']) && isset($images[$data['cover_index']])) {
            $cover = $images[$data['cover_index']];
            unset($images[$data['cover_index']]);
            array_unshift($images, $cover);
            $images = array_values($images);
        }

        $portfolio->update([
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'client_name' => $data['client_name'] ?? null,
            'location' => $data['location'] ?? null,
            'year' => $data['year'] ?? null,
            'category_id' => $data['category_id'] ?? null,
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'images' => $images,
        ]);
        $this->syncFeatured($portfolio, $portfolio->is_featured);

        return response()->json(['message' => 'Réalisation mise à jour.', 'portfolio' => $portfolio->fresh('category')]);
    }

    // bascule « coup de cœur » (un seul par profil)
    public function feature(Request $request, Portfolio $portfolio)
    {
        abort_unless($portfolio->artisan_profile_id === $this->profile($request)->id, 403, 'Non autorisé.');

        $featured = !$portfolio->is_featured;
        $portfolio->update(['is_featured' => $featured]);
        $this->syncFeatured($portfolio, $featured);

        return response()->json(['message' => $featured ? 'Réalisation mise en avant.' : 'Retiré des coups de cœur.', 'is_featured' => $featured]);
    }

    public function destroy(Request $request, Portfolio $portfolio)
    {
        abort_unless($portfolio->artisan_profile_id === $this->profile($request)->id, 403, 'Non autorisé.');

        foreach ($portfolio->images ?? [] as $url) {
            $path = SafePath::storagePathFromUrl((string) $url);
            if ($path !== null && $path !== '') {
                Storage::disk('public')->delete($path);
            }
        }
        $portfolio->delete();

        return response()->json(['message' => 'Réalisation supprimée.']);
    }

    // Admin : « À la une » de la plateforme (recherche/homepage propulsées par ce tag)
    public function adminList(Request $request)
    {
        $items = Portfolio::with(['artisanProfile.user:id,first_name,last_name,avatar', 'category:id,name'])
            ->latest()
            ->limit(15)
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'title' => $p->title,
                'cover' => $p->images[0] ?? null,
                'is_featured' => (bool) $p->is_featured,
                'artisan' => trim(($p->artisanProfile?->user?->first_name ?? '') . ' ' . ($p->artisanProfile?->user?->last_name ?? '')),
                'category' => $p->category?->name,
                'views' => (int) ($p->views_count ?? 0),
            ]);

        return response()->json(['portfolios' => $items]);
    }

    public function adminFeature(Request $request, Portfolio $portfolio)
    {
        $newValue = !$portfolio->is_featured;
        $portfolio->update(['is_featured' => $newValue]);
        if ($newValue) {
            $this->syncFeatured($portfolio, true);
        }

        \App\Services\Audit::log('portfolio.feature', 'portfolio', $portfolio->id, ['featured' => $newValue, 'title' => $portfolio->title]);

        return response()->json(['message' => $newValue ? 'Réalisation mise à la une ✨' : 'Retirée de la une.', 'is_featured' => $newValue]);
    }

    // Compteur de vues d'une réalisation (consultation publique, une fois par visiteur/heure)
    public function trackView(Request $request, Portfolio $portfolio)
    {
        $viewer = $request->user();
        $key = $viewer ? 'u' . $viewer->id : 'ip' . $request->ip();
        $cacheKey = "portfolio-view:{$portfolio->id}:{$key}";

        if (\Illuminate\Support\Facades\Cache::add($cacheKey, 1, 3600)) {
            $portfolio->increment('views_count');
        }

        return response()->json(['views' => $portfolio->fresh()->views_count]);
    }
}
