<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Models\Subscription;
use App\Services\Audit;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PlanController extends Controller
{
    // Public : offres actives affichées sur la page d'accueil et la page des tarifs
    public function index(Request $request)
    {
        $q = Plan::where('is_active', true)->orderBy('sort_order');
        if (in_array($request->audience, ['artisan', 'client'])) {
            $q->where('audience', $request->audience);
        }
        if (in_array($request->period, ['monthly', 'annual'])) {
            $q->where('billing_period', $request->period);
        }
        return response()->json(['plans' => $q->get()]);
    }

    // Admin : toutes les offres, avec le nombre d'abonnés actifs
    public function adminIndex()
    {
        $plans = Plan::orderBy('audience')->orderBy('sort_order')->get()->map(function ($p) {
            $p->subscribers = Subscription::where('plan', $p->code)->where('status', 'active')->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))->count();
            return $p;
        });

        return response()->json(['plans' => $plans]);
    }

    private function rules(?Plan $plan = null): array
    {
        return [
            'code' => ['required', 'alpha_dash', 'max:50', Rule::unique('plans', 'code')->ignore($plan?->id)],
            'audience' => ['required', 'in:artisan,client'],
            'name' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:300'],
            'price' => ['required', 'integer', 'min:0'],
            'duration_days' => ['required', 'integer', 'min:1', 'max:3650'],
            'portfolio_limit' => ['required', 'integer', 'min:1', 'max:1000'],
            'boosts_count' => ['required', 'integer', 'min:0', 'max:100'],
            'favorites_limit' => ['nullable', 'integer', 'min:0', 'max:100000'], // vide = illimité
            'bookings_limit' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'offers_limit' => ['nullable', 'integer', 'min:0', 'max:100000'],
            'badge' => ['boolean'],
            'search_boost' => ['boolean'],
            'analytics' => ['boolean'],
            'priority_support' => ['boolean'],
            'guarantee' => ['boolean'], // intervention garantie 30 jours (offres technicien)
            'video_calls' => ['boolean'], // appels vidéo depuis la messagerie
            'video_calls_limit' => ['nullable', 'integer', 'min:0', 'max:100000'], // null = illimité (si vidéo incluse), 0 = non inclus
            'perks' => ['nullable', 'array', 'max:12'],
            'perks.*.text' => ['required', 'string', 'max:140'],
            'perks.*.included' => ['required', 'boolean'],
            'is_popular' => ['boolean'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());
        $data['guarantee'] = !empty($data['guarantee']) && $data['audience'] === 'artisan'; // garantie réservée aux offres technicien
        if (!empty($data['is_popular'])) {
            Plan::where('audience', $data['audience'])->update(['is_popular' => false]);
        }
        $plan = Plan::create($data);
        Audit::log('plan.create', 'plan', $plan->id, ['code' => $plan->code, 'price' => $plan->price]);
        return response()->json(['message' => 'Offre créée.', 'plan' => $plan], 201);
    }

    public function update(Request $request, Plan $plan)
    {
        $data = $request->validate($this->rules($plan));

        // L'offre gratuite de base de chaque public ne peut ni changer de code ou de public, ni devenir payante, ni être désactivée
        if ($plan->is_default) {
            $data['code'] = $plan->code;
            $data['audience'] = $plan->audience;
            $data['price'] = 0;
            $data['is_active'] = true;
            $data['guarantee'] = false; // l'offre gratuite ne bénéficie pas de la garantie
        } elseif ($data['audience'] !== $plan->audience && Subscription::where('plan', $plan->code)->exists()) {
            return response()->json(['message' => "Impossible de changer le public d'une offre qui a déjà des abonnés."], 422);
        }
        if (!array_key_exists('guarantee', $data)) {
            $data['guarantee'] = $plan->guarantee;
        }
        $data['guarantee'] = (bool) $data['guarantee'] && $data['audience'] === 'artisan';
        if (!empty($data['is_popular'])) {
            Plan::where('id', '!=', $plan->id)->where('audience', $data['audience'])->update(['is_popular' => false]);
        }

        $old = $plan->only(['price', 'is_active']);
        $plan->update($data);
        Audit::log('plan.update', 'plan', $plan->id, ['code' => $plan->code, 'before' => $old, 'after' => $plan->only(['price', 'is_active'])]);

        return response()->json(['message' => 'Offre mise à jour.', 'plan' => $plan]);
    }

    public function destroy(Plan $plan)
    {
        if ($plan->is_default) {
            return response()->json(['message' => "L'offre gratuite de base ne peut pas être supprimée."], 422);
        }
        if (Subscription::where('plan', $plan->code)->where('status', 'active')->exists()) {
            return response()->json(['message' => 'Des artisans sont encore abonnés à cette offre : désactivez-la plutôt que de la supprimer.'], 422);
        }

        Audit::log('plan.delete', 'plan', $plan->id, ['code' => $plan->code]);
        $plan->delete();

        return response()->json(['message' => 'Offre supprimée.']);
    }
}
