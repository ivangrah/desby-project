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

    public function index(Request $request)
    {
        $profile = $this->profile($request);
        return response()->json([
            'portfolios' => $profile->portfolios()->with('category')->latest()->get(),
            'limit' => $this->limit($request),
        ]);
    }

    public function store(Request $request)
    {
        $profile = $this->profile($request);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'images' => ['required', 'array', 'min:1', 'max:6'],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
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
            'category_id' => $data['category_id'] ?? null,
            'images' => $urls,
        ]);

        return response()->json(['message' => 'Réalisation ajoutée.', 'portfolio' => $item->load('category')], 201);
    }

    public function update(Request $request, Portfolio $portfolio)
    {
        abort_unless($portfolio->artisan_profile_id === $this->profile($request)->id, 403, 'Non autorisé.');

        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'category_id' => ['nullable', 'exists:categories,id'],
        ]);

        $portfolio->update($data);
        return response()->json(['message' => 'Réalisation mise à jour.', 'portfolio' => $portfolio->load('category')]);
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
}
