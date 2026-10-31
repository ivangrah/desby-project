<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PaymentTransaction;
use App\Models\Plan;
use App\Models\Subscription;
use App\Services\GeniusPayService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use App\Models\User;
use App\Services\Notifier;
use App\Services\Entitlements;

class PaymentController extends Controller
{
    protected GeniusPayService $geniusPayService;

    public function __construct(GeniusPayService $geniusPayService)
    {
        $this->geniusPayService = $geniusPayService;
    }

    /**
     * Initier le paiement d'un abonnement via Genius Pay
     */
    public function initiate(Request $request)
    {
        $user = $request->user();
        if (!in_array($user->role, ['client', 'artisan'])) {
            return response()->json(['message' => 'Les abonnements sont réservés aux clients et aux artisans.'], 403);
        }

        $request->validate([
            'plan' => ['required', 'string'],
        ]);

        $planModel = Plan::where('code', $request->plan)->where('is_active', true)->where('price', '>', 0)
            ->where('audience', Entitlements::audience($user))->first();
        if (!$planModel) {
            return response()->json(['message' => "Cette formule n'est pas disponible pour votre profil."], 422);
        }

        $plan = $planModel->code;
        $amount = $planModel->price;
        $reference = 'DESBY-SUB-' . strtoupper(\Illuminate\Support\Str::random(20));

        // Initialiser auprès de Genius Pay
        $paymentData = $this->geniusPayService->initiatePayment([
            'amount' => $amount,
            'description' => "Abonnement Desby " . $planModel->name . ($user->role === 'client' ? ' - Client ' : ' - Artisan ') . $user->first_name . " " . $user->last_name,
            'currency' => 'XOF',
        ]);

        if (!$paymentData || !isset($paymentData['data']['checkout_url'])) {
            return response()->json(['message' => 'Impossible de contacter la passerelle de paiement.'], 500);
        }

        // Créer la transaction locale
        PaymentTransaction::create([
            'user_id' => $user->id,
            'subscription_plan' => $plan,
            'amount' => $amount,
            'reference' => $reference,
            'status' => 'pending',
            'payment_id' => $paymentData['data']['payment_id'] ?? null,
        ]);

        return response()->json([
            'checkout_url' => $paymentData['data']['checkout_url'],
            'reference' => $reference,
        ]);
    }

    /**
     * Callback / Webhook asynchrone reçu de Genius Pay
     */
    public function webhook(Request $request)
    {
        // Signature Genius Pay : HMAC-SHA256 de « timestamp.corps » dans X-Webhook-Signature, horodatage dans X-Webhook-Timestamp.
        // Obligatoire dès que GENIUS_PAY_WEBHOOK_SECRET est défini (sinon n'importe qui pourrait simuler un paiement).
        $secret = config('services.geniuspay.webhook_secret');
        if ($secret) {
            $given = preg_replace('/^sha256=/i', '', (string) $request->header('X-Webhook-Signature', ''));
            $timestamp = (string) $request->header('X-Webhook-Timestamp', '');
            $expected = hash_hmac('sha256', $timestamp . '.' . $request->getContent(), $secret);
            if ($timestamp === '' || !hash_equals($expected, $given)) {
                Log::warning('Webhook Genius Pay rejeté : signature invalide.');
                return response()->json(['message' => 'Signature invalide.'], 401);
            }
            // Anti-rejeu : un webhook intercepté ne peut pas être renvoyé plus tard
            if (abs(time() - (int) $timestamp) > 300) {
                Log::warning('Webhook Genius Pay rejeté : horodatage trop ancien.');
                return response()->json(['message' => 'Horodatage expiré.'], 401);
            }
        } elseif (!app()->environment(['local', 'testing'])) {
            Log::error('GENIUS_PAY_WEBHOOK_SECRET manquant : webhook refusé (seuls local/testing acceptent les webhooks non signés).');
            return response()->json(['message' => 'Webhook non configuré.'], 503);
        }

        Log::info('Webhook Genius Pay reçu: ' . json_encode($request->all()));

        $event = $request->input('event') ?? $request->header('X-Webhook-Event');
        $payloadData = $request->input('data');

        if (!$event || !$payloadData) {
            return response()->json(['message' => 'Payload invalide.'], 400);
        }

        // Dans la v1, le webhook renvoie la référence
        $reference = $payloadData['reference'] ?? null;
        $paymentId = $payloadData['payment_id'] ?? null;

        if (!$reference) {
            return response()->json(['message' => 'Référence manquante.'], 400);
        }

        // Trouver la transaction locale
        $transaction = PaymentTransaction::where('reference', $reference)->first();

        if (!$transaction) {
            Log::warning("Transaction avec la référence {$reference} non trouvée.");
            return response()->json(['message' => 'Transaction introuvable.'], 404);
        }

        if ($transaction->status === 'completed') {
            return response()->json(['message' => 'Déjà traitée.']);
        }

        $paidAmount = $payloadData['amount'] ?? null;
        $paid = in_array($event, ['payment.success', 'payment.completed'], true);
        if ($paid && $paidAmount !== null && (int) $paidAmount !== (int) $transaction->amount) {
            Log::warning("Montant incohérent pour {$reference}: attendu {$transaction->amount}, reçu {$paidAmount}.");
            $transaction->update(['status' => 'failed']);
            return response()->json(['message' => 'Montant incohérent.'], 422);
        }

        if ($paid) {
            // Mettre à jour la transaction
            $transaction->update([
                'status' => 'completed',
                'payment_id' => $paymentId ?? $transaction->payment_id,
            ]);

            // Fonctionnalités et durée définies par l'administrateur dans la table `plans`
            $plan = $transaction->subscription_plan;
            $planModel = Plan::where('code', $plan)->first();
            $features = $planModel ? $planModel->features() : [];
            $days = $planModel->duration_days ?? 30;

            $transaction->update([
                'invoice_number' => 'DESBY-' . now()->format('Y') . '-' . str_pad((string) $transaction->id, 6, '0', STR_PAD_LEFT),
                'paid_at' => now(),
                'method' => $payloadData['method'] ?? 'Mobile Money',
            ]);

            // Activation : renouvellement de la même offre = on prolonge à partir de l'échéance ;
            // changement d'offre = les jours payés restants sont reportés (aucune perte)
            $existing = Subscription::where('user_id', $transaction->user_id)->first();
            $existingPlan = $existing ? Plan::where('code', $existing->plan)->first() : null;
            $sameRenewal = $existing && $existing->plan === $plan && $existing->isEntitled();
            $carry = ($existing && $existing->isEntitled() && $existingPlan && $existingPlan->price > 0 && !$sameRenewal)
                ? max(0, (int) ceil(now()->floatDiffInDays($existing->expires_at, false))) : 0;
            $start = $sameRenewal ? $existing->expires_at : now();
            $expires = $sameRenewal ? $start->copy()->addDays($days) : now()->addDays($days + $carry);

            Subscription::updateOrCreate(
                ['user_id' => $transaction->user_id],
                [
                    'plan' => $plan,
                    'status' => 'active',
                    'started_at' => $sameRenewal ? $existing->started_at : now(),
                    'expires_at' => $expires,
                    'cancelled_at' => null,
                    'reminded_at' => null,
                    'features' => $features,
                ]
            );

            Subscription::where('user_id', $transaction->user_id)->update(['boosts_used' => 0]);
            Notifier::send(User::find($transaction->user_id), 'subscription.active', 'Abonnement activé', 'Votre formule ' . ($planModel->name ?? ucfirst($plan)) . ' est active pour ' . $days . ' jours. Votre facture est disponible dans « Mon abonnement ».', User::find($transaction->user_id)?->role === 'client' ? '/dashboard/subscription' : '/artisan/dashboard/subscription');

            Log::info("Abonnement {$plan} activé avec succès pour l'utilisateur ID: {$transaction->user_id}.");
        } elseif (in_array($event, ['payment.failed', 'payment.cancelled', 'payment.expired'], true)) {
            $transaction->update([
                'status' => 'failed',
                'payment_id' => $paymentId ?? $transaction->payment_id,
            ]);
            Log::info("La transaction {$reference} a échoué.");
        }

        return response()->json(['message' => 'OK']);
    }
}
