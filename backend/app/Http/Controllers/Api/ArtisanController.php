<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ArtisanProfile;
use App\Models\Plan;
use App\Models\User;
use Illuminate\Http\JsonResponse;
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

        // Filtrage par disponibilité en direct (techniciens actuellement disponibles)
        if ($request->boolean('available')) {
            $query->where('available_now', true);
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
            // Tri secondaire : score de badges (confiance) puis note globale
            $query->orderByRaw("(
                CASE WHEN artisan_profiles.verification_status = 'verified' OR artisan_profiles.is_approved = 1 THEN 1 ELSE 0 END +
                CASE WHEN artisan_profiles.average_rating >= 4.5 AND artisan_profiles.total_reviews >= 3 THEN 1 ELSE 0 END +
                CASE WHEN artisan_profiles.experience_years >= 5 THEN 1 ELSE 0 END +
                CASE WHEN artisan_profiles.available_now = 1 THEN 1 ELSE 0 END +
                CASE WHEN artisan_profiles.total_bookings >= 10 THEN 1 ELSE 0 END
            ) DESC")
            ->orderBy('average_rating', 'desc');
        }

        $artisans = $query->paginate((int) min(max((int) $request->input('per_page', 12), 1), 50));

        // Append des paramètres de requête à la pagination
        $artisans->appends($request->all());

        // Transformer pour inclure le plan d'abonnement et la garantie de l'offre
        $guarantees = Plan::pluck('guarantee', 'code');
        $badgeService = app(\App\Services\BadgeService::class);
        $artisans->getCollection()->transform(function ($profile) use ($guarantees, $badgeService) {
            try {
                $profile->user->load('subscription:id,user_id,plan,status,expires_at');
                $profile->guarantee = $this->hasGuarantee($profile->user->subscription, $guarantees);
                $profile->badges = $badgeService->forProfile($profile);
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::warning("Erreur transforme artisan #{$profile->id}: " . $e->getMessage());
                $profile->guarantee = false;
                $profile->badges = [];
            }
            return $profile;
        });

        return response()->json([
            'artisans' => $artisans
        ]);
    }

    // L'offre du technicien bénéficie-t-elle de la garantie « intervention garantie 30 jours » ?
    private function hasGuarantee($subscription, $guarantees = null): bool
    {
        if (!$subscription || !$subscription->isEntitled()) {
            return false;
        }
        $guarantees ??= Plan::pluck('guarantee', 'code');
        return (bool) ($guarantees[$subscription->plan] ?? false);
    }

    // Fiche profil détaillée d'un artisan
    public function show(Request $request, $id)
    {
        // Le front utilise l'id utilisateur ; on n'expose que les artisans approuvés
        $profile = ArtisanProfile::where('user_id', $id)
            ->where('is_approved', true)
            ->with([
                'user:id,first_name,last_name,avatar,city,role,phone',
                'user.subscription:id,user_id,plan,status,expires_at',
                'categories',
                'portfolios' => function ($q) {
                    $q->orderByDesc('is_featured')->orderByDesc('id')->with('category:id,name');
                },
                'availabilities',
                'reviews' => function ($q) {
                    $q->where('is_visible', true)->orderBy('created_at', 'desc')->with('client:id,first_name,last_name,avatar');
                }
            ])
            ->first();

        if (!$profile) {
            return response()->json(['message' => 'Artisan introuvable ou non approuvé.'], 404);
        }

        try {
            $plan = \App\Services\Entitlements::plan($profile->user);
        $profile->can_view_poster = $plan ? (bool) $plan->poster_profile : false;

        $profile->guarantee = $this->hasGuarantee($profile->user?->subscription);
            $profile->badges = app(\App\Services\BadgeService::class)->forProfile($profile);

            // Compteur de vues (hors visites de l'artisan lui-même)
            $viewer = auth('sanctum')->user();
            $viewerKey = $viewer ? 'u' . $viewer->id : 'ip' . $request->ip();
            if ((!$viewer || $viewer->id !== $profile->user_id) && \Illuminate\Support\Facades\Cache::add("profile-view:{$profile->id}:{$viewerKey}", 1, 3600)) {
                $profile->increment('views_count');
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Erreur affichage profil artisan #{$id}: " . $e->getMessage());
        }

        // Téléphone masqué : visible par tout le monde, partiellement masqué
        $rawPhone = $profile->user?->phone;
        $phoneMasked = null;
        if (is_string($rawPhone) && $rawPhone !== '') {
            $digits = preg_replace('/\D+/', '', $rawPhone);
            if (strlen($digits) >= 7) {
                $phoneMasked = substr($rawPhone, 0, 6) . str_repeat('•', max(0, strlen($rawPhone) - 9)) . substr($rawPhone, -3);
            } else {
                $phoneMasked = substr($rawPhone, 0, 1) . str_repeat('•', max(0, strlen($rawPhone) - 2)) . substr($rawPhone, -1);
            }
        }
        $profile->phone_masked = $phoneMasked;

        return response()->json([
            'artisan' => $profile
        ]);
    }

    // Disponibilité en direct du technicien connecté
    public function availability(Request $request)
    {
        $profile = ArtisanProfile::where('user_id', $request->user()->id)->firstOrFail();
        return response()->json(['available_now' => (bool) $profile->available_now]);
    }

    public function toggleAvailability(Request $request)
    {
        $data = $request->validate(['available_now' => ['required', 'boolean']]);
        $profile = ArtisanProfile::where('user_id', $request->user()->id)->firstOrFail();
        // Champ hors $fillable : assigné explicitement, jamais reçu de masse
        $profile->forceFill(['available_now' => $data['available_now']])->save();

        return response()->json([
            'message' => $profile->available_now ? 'Vous êtes maintenant disponible.' : 'Vous êtes marqué en mission.',
            'available_now' => (bool) $profile->available_now,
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
            $rules['bio'] = ['nullable', 'string', 'max:2000'];
            $rules['experience_years'] = ['nullable', 'integer', 'min:0'];
            $rules['intervention_zones'] = ['nullable', 'array'];
            $rules['pricing'] = ['nullable', 'array'];
            $rules['pricing.min'] = ['nullable', 'integer', 'min:0', 'max:100000000'];
            $rules['pricing.max'] = ['nullable', 'integer', 'min:0', 'max:100000000'];
            $rules['pricing.type'] = ['nullable', 'string', 'max:40'];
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

    // Photo de profil : envoi d'un vrai fichier (pour tous les utilisateurs : client, artisan, admin)
    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'avatar.required' => 'La photo de profil est requise.',
            'avatar.image' => 'Le fichier doit être une image.',
            'avatar.mimes' => 'Format invalide (JPG, PNG ou WebP uniquement).',
            'avatar.max' => 'La taille maximale de la photo est de 2 Mo.',
        ]);

        $user = $request->user();
        $path = $request->file('avatar')->store('avatars', 'public');
        $user->update(['avatar' => Storage::disk('public')->url($path)]);

        return response()->json([
            'message' => 'Photo de profil mise à jour avec succès.',
            'avatar' => $user->avatar,
            'user' => $user,
        ]);
    }
}
