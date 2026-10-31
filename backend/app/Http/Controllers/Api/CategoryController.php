<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    // Liste des catégories actives
    public function index()
    {
        $categories = Category::where('is_active', true)
            ->withCount(['artisans' => function ($query) {
                $query->where('is_approved', true);
            }])
            ->get();

        return response()->json([
            'categories' => $categories
        ]);
    }

    // Détail d'une catégorie
    public function show(Category $category)
    {
        if (!$category->is_active) {
            return response()->json(['message' => 'Catégorie inactive.'], 404);
        }

        return response()->json([
            'category' => $category->load(['parent', 'children'])
        ]);
    }
}
