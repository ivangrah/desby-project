<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArtisanProfile;
use App\Models\Category;
use Illuminate\Http\Request;

class EstimatorController extends Controller
{
    // Fourchettes de prix de base (FCFA) par catégorie, utilisées quand aucun artisan n'a de pricing renseigné
    private const BASE_PRICES = [
        1 => [15000, 45000],   // Plomberie
        2 => [12000, 40000],   // Électricien
        3 => [20000, 80000],   // Menuiserie
        4 => [25000, 120000],  // Maçonnerie
        5 => [15000, 60000],   // Peinture
        6 => [20000, 90000],   // Climatisation
        7 => [10000, 35000],   // Serrurerie
        8 => [15000, 50000],   // Jardinier
        9 => [20000, 80000],   // Mécanicien
        10 => [8000, 40000],   // Couturier
        11 => [15000, 60000],  // Peintre
    ];

    // Estimation instantanée du coût d'une prestation (avant inscription)
    public function show(Request $request)
    {
        $data = $request->validate([
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'urgent' => ['nullable', 'boolean'],
            'city' => ['nullable', 'string', 'max:80'],
        ]);

        $category = Category::find($data['category_id']);
        $urgent = (bool) ($data['urgent'] ?? false);

        // Agrégation des tarifs réels des artisans approuvés pour cette catégorie
        $profiles = ArtisanProfile::whereHas('categories', fn ($q) => $q->where('categories.id', $data['category_id']))
            ->where('is_approved', true)
            ->whereNotNull('pricing')
            ->get();

        $mins = $profiles->map(fn ($p) => (int) ($p->pricing['min'] ?? 0))->filter(fn ($n) => $n > 0);
        $maxs = $profiles->map(fn ($p) => (int) ($p->pricing['max'] ?? 0))->filter(fn ($n) => $n > 0);

        if ($mins->isEmpty() || $maxs->isEmpty()) {
            [$baseMin, $baseMax] = self::BASE_PRICES[$data['category_id']] ?? [15000, 60000];
        } else {
            $baseMin = (int) round($mins->min());
            $baseMax = (int) round($maxs->max());
        }

        // Urgence : déplacement immédiat = majoration ~30 %
        $multiplier = $urgent ? 1.3 : 1.0;
        $min = (int) round($baseMin * $multiplier / 1000) * 1000;
        $max = (int) round($baseMax * $multiplier / 1000) * 1000;

        return response()->json([
            'category' => ['id' => $category->id, 'name' => $category->name, 'icon' => $category->icon],
            'min' => $min,
            'max' => $max,
            'currency' => 'FCFA',
            'urgent' => $urgent,
            'sample_size' => $profiles->count(),
            'label' => $urgent ? 'Intervention urgente' : 'Intervention standard',
        ]);
    }
}
