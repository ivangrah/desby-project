<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArtisanProfile;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ArtisanController extends Controller
{
    // Recherche et filtrage des artisans
    public function index(Request $request)
    {
        $query = ArtisanProfile::where('is_approved', true)
            ->with(['user:id,first_name,last_name,avatar,city,role', 'categories']);

        // Filtrage par catégorie
        if ($request->has('category_id')) {
            $query->whereHas('categories', function ($q) use ($request) {
                $q->where('categories.id', $request->category_id);
            });
        } elseif ($request->has('category_slug')) {
            $query->whereHas('categories', function ($q) use ($request) {
                $q->where('categories.slug', $request->category_slug);
            });
        }

        // Filtrage par ville
        if ($request->has('city') && $request->city !== '') {
            $query->whereHas('user', function ($q) use ($request) {
                $q->where('city', 'like', '%' . $request->city . '%');
            });
        }

        // Filtrage par note minimale
        if ($request->has('rating')) {
            $query->where('average_rating', '>=', floatval($request->rating));
        }

        // Filtrage par années d'expérience
        if ($request->has('experience')) {
            $query->where('experience_years', '>=', intval($request->experience));
        }

        // Filtrage uniquement artisans vérifiés
        if ($request->boolean('verified')) {
            $query->where('verification_status', 'verified');
        }

        // Recherche textuelle (nom, prénom, bio)
        if ($request->has('search') && $request->search !== '') {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('bio', 'like', '%' . $search . '%')
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('first_name', 'like', '%' . $search . '%')
                        ->orWhere('last_name', 'like', '%' . $search . '%');
                  });
            });
        }

        // Tri
        // Priorité par défaut : les abonnements payants (pro, premium puis free)
        $query->join('users', 'artisan_profiles.user_id', '=', 'users.id')
              ->leftJoin('subscriptions', function ($join) {
                  $join->on('users.id', '=', 'subscriptions.user_id')
                       ->where('subscriptions.status', '=', 'active')
                       ->where(function ($q) {
                           $q->whereNull('subscriptions.expires_at')->orWhere('subscriptions.expires_at', '>', now());
                       });
              })
              ->select('artisan_profiles.*')
              // Profils boostés d'abord, puis Pro et Premium
              ->orderByRaw('CASE WHEN artisan_profiles.boosted_until > NOW() THEN 0 ELSE 1 END ASC')
              ->leftJoin('plans', 'plans.code', '=', 'subscriptions.plan')
              // Les offres avec « mise en avant » passent d'abord, la plus chère en tête
              ->orderByRaw('CASE WHEN plans.search_boost = 1 THEN plans.price ELSE 0 END DESC');

        if ($request->has('sort')) {
            if ($request->sort === 'rating') {
                $query->orderBy('average_rating', 'desc');
            } elseif ($request->sort === 'experience') {
                $query->orderBy('experience_years', 'desc');
            } elseif ($request->sort === 'price_asc') {
                // Tri par prix min estimé (stocké en JSON ou brut)
                // MySQL JSON extract syntax
                $query->orderByRaw("CAST(JSON_UNQUOTE(JSON_EXTRACT(pricing, '$.min')) AS DECIMAL) ASC");
            } elseif ($request->sort === 'price_desc') {
                $query->orderByRaw("CAST(JSON_UNQUOTE(JSON_EXTRACT(pricing, '$.min')) AS DECIMAL) DESC");
            }
        } else {
            // Tri secondaire par note globale
            $query->orderBy('average_rating', 'desc');
        }

        $artisans = $query->paginate(12);

        // Append des paramètres de requête à la pagination
        $artisans->appends($request->all());

        // Transformer pour inclure le plan d'abonnement
        $artisans->getCollection()->transform(function ($profile) {
            $profile->user->load('subscription:id,user_id,plan,status,expires_at');
            return $profile;
        });

        return response()->json([
            'artisans' => $artisans
        ]);
    }

    // Fiche profil détaillée d'un artisan
    public function show(Request $request, $id)
    {
        // Le front utilise l'id utilisateur ; on n'expose que les artisans approuvés
        $profile = ArtisanProfile::where('user_id', $id)
            ->where('is_approved', true)
            ->with([
                'user:id,first_name,last_name,avatar,city,role',
                'user.subscription:id,user_id,plan,status,expires_at',
                'categories',
                'portfolios',
                'availabilities',
                'reviews' => function ($q) {
                    $q->where('is_visible', true)->orderBy('created_at', 'desc')->with('client:id,first_name,last_name,avatar');
                }
            ])
            ->firstOrFail();

        // Compteur de vues (hors visites de l'artisan lui-même)
        $viewer = auth('sanctum')->user();
        $viewerKey = $viewer ? 'u' . $viewer->id : 'ip' . $request->ip();
        if ((!$viewer || $viewer->id !== $profile->user_id) && \Illuminate\Support\Facades\Cache::add("profile-view:{$profile->id}:{$viewerKey}", 1, 3600)) {
            $profile->increment('views_count');
        }

        return response()->json([
            'artisan' => $profile
        ]);
    }

    // Mettre à jour le profil de l'utilisateur connecté (Artisan ou Client)
    public function update(Request $request)
    {
        $user = $request->user();

        $rules = [
            'first_name' => ['nullable', 'string', 'max:255'],
            'last_name' => ['nullable', 'string', 'max:255'],
            'city' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'regex:/^(\+225[0-9]{10}|\+(?!225)[1-9][0-9]{7,14})$/', \Illuminate\Validation\Rule::unique('users', 'phone')->ignore($user->id)],
        ];

        if ($user->role === 'artisan') {
            $rules['bio'] = ['nullable', 'string'];
            $rules['experience_years'] = ['nullable', 'integer', 'min:0'];
            $rules['intervention_zones'] = ['nullable', 'array'];
            $rules['pricing'] = ['nullable', 'array'];
            $rules['intervention_zones.*'] = ['string', 'max:80'];
            $rules['category_ids'] = ['nullable', 'array', 'min:1'];
            $rules['category_ids.*'] = ['exists:categories,id'];
        }

        $validated = $request->validate($rules);

        // Mise à jour de la table User
        $userFields = $request->only(['first_name', 'last_name', 'city', 'phone']);
        if (!empty($userFields)) {
            $user->update($userFields);
        }

        // Mise à jour de la table ArtisanProfile (si artisan)
        if ($user->role === 'artisan') {
            $profile = $user->artisanProfile;
            $profileFields = $request->only(['bio', 'experience_years', 'intervention_zones', 'pricing']);
            if ($profile) {
                $profile->update($profileFields);
                if ($request->has('category_ids')) {
                    $profile->categories()->sync($request->category_ids);
                }
            }
        }

        // Recharger les relations
        $relations = [];
        if ($user->role === 'artisan') {
            $relations[] = 'artisanProfile.categories';
            $relations[] = 'subscription';
            $relations[] = 'artisanProfile.portfolios';
        }

        return response()->json([
            'message' => 'Profil mis à jour avec succès.',
            'user' => $user->load($relations)
        ]);
    }

    // Photo de profil : envoi d'un vrai fichier (au lieu d'un base64 dans la base)
    public function uploadAvatar(Request $request)
    {
        $request->validate(['avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048']]);

        $user = $request->user();
        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar' => Storage::disk('public')->url($path)]);

        return response()->json(['message' => 'Photo mise à jour.', 'avatar' => $user->avatar]);
    }
}
