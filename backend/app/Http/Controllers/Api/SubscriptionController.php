<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PaymentTransaction;
use App\Models\Plan;
use App\Services\Entitlements;
use App\Services\Loyalty;
use App\Services\Notifier;
use Illuminate\Http\Request;

// « Mon abonnement » : vue complète pour un client comme pour un artisan
class SubscriptionController extends Controller
{
    public function show(Request $request)
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['client', 'artisan']), 403, 'Réservé aux clients et artisans.');

        $audience = Entitlements::audience($user);
        $sub = Entitlements::subscription($user);
        $plan = Entitlements::plan($user);
        $paid = $plan && $plan->price > 0;

        $daysLeft = $paid && $sub?->expires_at ? max(0, (int) ceil(now()->floatDiffInDays($sub->expires_at, false))) : null;
        $totalDays = $paid && $sub?->started_at && $sub?->expires_at ? max(1, (int) ceil($sub->started_at->floatDiffInDays($sub->expires_at))) : null;

        // Paiement lancé mais pas encore confirmé par la passerelle (moins de 24 h)
        $pending = PaymentTransaction::where('user_id', $user->id)->where('status', 'pending')
            ->where('created_at', '>=', now()->subDay())->latest()->first();

        return response()->json([
            'audience' => $audience,
            'plan' => $plan,
            'subscription' => $sub ? [
                'plan' => $sub->plan, 'status' => $sub->status, 'started_at' => $sub->started_at, 'expires_at' => $sub->expires_at,
                'cancelled_at' => $sub->cancelled_at, 'boosts_used' => $sub->boosts_used,
            ] : null,
            'is_paid' => $paid,
            'days_left' => $daysLeft,
            'total_days' => $totalDays,
            'will_renew' => $paid && !$sub?->cancelled_at,
            'usage' => Entitlements::usage($user),
            'loyalty_discount' => $user->role === 'client' ? Loyalty::discount($user) : 0,
            'loyalty_badge' => $user->role === 'client' ? Loyalty::badge($user) : null,
            'pending_payment' => $pending ? ['reference' => $pending->reference, 'plan' => $pending->subscription_plan, 'amount' => $pending->amount, 'created_at' => $pending->created_at] : null,
            'plans' => Plan::where('audience', $audience)->where('is_active', true)->orderBy('sort_order')->get(),
        ]);
    }

    // Résiliation « en fin de période » : l'abonné garde ses avantages jusqu'à l'échéance, puis repasse à l'offre gratuite
    public function cancel(Request $request)
    {
        $user = $request->user();
        $sub = Entitlements::subscription($user);

        if (!$sub || !Entitlements::isPaid($user)) {
            return response()->json(['message' => "Vous n'avez pas d'abonnement payant à résilier."], 422);
        }
        if ($sub->cancelled_at) {
            return response()->json(['message' => 'Votre abonnement est déjà résilié.'], 422);
        }

        $sub->update(['cancelled_at' => now()]);
        Notifier::send($user, 'subscription.cancelled', 'Abonnement résilié', 'Vos avantages restent actifs jusqu\'au ' . $sub->expires_at->translatedFormat('d F Y') . '.', $user->role === 'artisan' ? '/artisan/dashboard/subscription' : '/dashboard/subscription');

        return response()->json(['message' => 'Abonnement résilié. Vos avantages restent actifs jusqu\'au ' . $sub->expires_at->translatedFormat('d F Y') . '.']);
    }

    // Annule la résiliation tant que l'échéance n'est pas atteinte
    public function resume(Request $request)
    {
        $sub = Entitlements::subscription($request->user());

        if (!$sub || !$sub->cancelled_at) {
            return response()->json(['message' => "Aucune résiliation à annuler."], 422);
        }

        $sub->update(['cancelled_at' => null, 'reminded_at' => null]);

        return response()->json(['message' => 'Résiliation annulée : votre abonnement reste actif.']);
    }
}
