<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PaymentTransaction;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Audit;
use App\Services\Entitlements;
use App\Services\Notifier;
use Illuminate\Http\Request;

// Facturation : transactions, revenus, abonnements, facturation manuelle
class AdminBillingController extends Controller
{
    public function transactions(Request $request)
    {
        $data = $request->validate([
            'status' => ['nullable', 'in:completed,pending,failed,refunded'],
            'plan' => ['nullable', 'string', 'max:40'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $q = PaymentTransaction::with('user')->latest();

        if (!empty($data['status'])) $q->where('status', $data['status']);
        if (!empty($data['plan'])) $q->where('subscription_plan', $data['plan']);
        if (!empty($data['from'])) $q->whereDate('created_at', '>=', $data['from']);
        if (!empty($data['to'])) $q->whereDate('created_at', '<=', $data['to']);
        if (!empty($data['search'])) {
            $s = addcslashes($data['search'], '%_\\');
            $q->where(fn ($w) => $w->where('reference', 'like', "%$s%")->orWhere('invoice_number', 'like', "%$s%")
                ->orWhereHas('user', fn ($u) => $u->where('first_name', 'like', "%$s%")->orWhere('last_name', 'like', "%$s%")->orWhere('email', 'like', "%$s%")));
        }

        $completed = PaymentTransaction::where('status', 'completed');

        return response()->json([
            'transactions' => $q->paginate(15),
            'totals' => [
                'revenue_total' => (int) (clone $completed)->sum('amount'),
                'revenue_month' => (int) (clone $completed)->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()])->sum('amount'),
                'count_completed' => (clone $completed)->count(),
                'count_pending' => PaymentTransaction::where('status', 'pending')->count(),
                'count_failed' => PaymentTransaction::where('status', 'failed')->count(),
                'mrr' => $this->mrr(),
            ],
        ]);
    }

    // Revenu mensuel récurrent estimé : somme des prix des abonnements payants actifs
    private function mrr(): int
    {
        $prices = Plan::pluck('price', 'code');
        return (int) Subscription::where('status', 'active')->whereNull('cancelled_at')
            ->where('expires_at', '>', now())->pluck('plan')
            ->sum(fn ($code) => $prices[$code] ?? 0);
    }

    public function subscriptions(Request $request)
    {
        $paidCodes = Plan::where('price', '>', 0)->pluck('code');
        $q = Subscription::with(['user.subscription'])->whereIn('plan', $paidCodes)->orderBy('expires_at');
        if ($request->filled('plan')) $q->where('plan', $request->plan);
        if ($request->filled('audience')) $q->whereHas('user', fn ($u) => $u->where('role', $request->audience));
        if ($request->filled('state')) {
            match ($request->state) {
                'active' => $q->where('expires_at', '>', now())->whereNull('cancelled_at'),
                'cancelled' => $q->where('expires_at', '>', now())->whereNotNull('cancelled_at'),
                'expired' => $q->where('expires_at', '<=', now()),
                default => null,
            };
        }

        return response()->json(['subscriptions' => $q->paginate(15)]);
    }

    // Offrir / attribuer une formule à un client ou à un artisan (geste commercial, paiement hors-ligne…)
    public function grant(Request $request)
    {
        $data = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'plan' => ['required', 'exists:plans,code'],
            'days' => ['nullable', 'integer', 'min:1', 'max:3650'],
            'amount' => ['nullable', 'integer', 'min:0'],
            'note' => ['nullable', 'string', 'max:200'],
        ]);

        $user = User::findOrFail($data['user_id']);
        abort_unless(in_array($user->role, ['client', 'artisan']), 422, 'Seuls les clients et les artisans peuvent recevoir une formule.');

        $plan = Plan::where('code', $data['plan'])->firstOrFail();
        abort_unless($plan->audience === Entitlements::audience($user), 422, "Cette offre est réservée aux " . ($plan->audience === 'client' ? 'clients' : 'artisans') . '.');
        $days = (int) ($data['days'] ?? $plan->duration_days ?? 30);

        Subscription::updateOrCreate(['user_id' => $user->id], [
            'plan' => $plan->code, 'status' => 'active', 'started_at' => now(),
            'expires_at' => now()->addDays($days), 'cancelled_at' => null, 'reminded_at' => null,
            'features' => $plan->features(), 'boosts_used' => 0,
        ]);

        // Trace comptable : transaction manuelle (montant 0 = offert)
        $tx = PaymentTransaction::create([
            'user_id' => $user->id, 'subscription_plan' => $plan->code, 'amount' => $data['amount'] ?? 0,
            'reference' => 'MANUEL-' . strtoupper(uniqid()), 'status' => 'completed', 'method' => $data['note'] ?? 'Attribution administrateur',
            'paid_at' => now(),
        ]);
        $tx->update(['invoice_number' => 'DESBY-' . now()->format('Y') . '-' . str_pad((string) $tx->id, 6, '0', STR_PAD_LEFT)]);

        Audit::log('subscription.grant', 'user', $user->id, ['plan' => $plan->code, 'days' => $days, 'amount' => $tx->amount]);
        Notifier::send($user, 'subscription.active', 'Abonnement activé', "La formule {$plan->name} vous a été attribuée pour $days jours.", $user->role === 'client' ? '/dashboard/subscription' : '/artisan/dashboard/subscription');

        return response()->json(['message' => "Formule {$plan->name} attribuée à {$user->first_name}."]);
    }

    public function revoke(User $user)
    {
        $free = Entitlements::defaultPlan(Entitlements::audience($user));
        Subscription::updateOrCreate(['user_id' => $user->id], [
            'plan' => $free->code ?? 'free', 'status' => 'active', 'started_at' => now(), 'expires_at' => now()->addYears(10),
            'cancelled_at' => null, 'reminded_at' => null, 'features' => $free ? $free->features() : [], 'boosts_used' => 0,
        ]);
        Audit::log('subscription.revoke', 'user', $user->id);
        Notifier::send($user, 'subscription.expired', 'Abonnement résilié', "Votre formule a été résiliée par un administrateur. Vous êtes repassé à l'offre gratuite.", $user->role === 'client' ? '/dashboard/subscription' : '/artisan/dashboard/subscription');

        return response()->json(['message' => "Abonnement résilié : retour à l'offre gratuite."]);
    }

    public function refund(PaymentTransaction $transaction)
    {
        abort_unless($transaction->status === 'completed', 422, 'Seule une transaction réglée peut être remboursée.');

        $transaction->update(['status' => 'refunded']);
        $this->revoke(User::findOrFail($transaction->user_id));
        Audit::log('transaction.refund', 'transaction', $transaction->id, ['amount' => $transaction->amount]);

        return response()->json(['message' => 'Transaction marquée comme remboursée. Pensez à effectuer le remboursement côté Genius Pay.']);
    }
}
