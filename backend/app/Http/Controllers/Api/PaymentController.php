<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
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
        $originalAmount = null;
        $discountPercent = 0;

        // Fidélisation : remise automatique pour les clients fidèles (réservations terminées)
        if ($user->role === 'client' && ($discountPercent = \App\Services\Loyalty::discount($user)) > 0) {
            $originalAmount = $amount;
            $amount = max(1, (int) round($amount * (100 - $discountPercent) / 100));
        }

        // Parrainage : les crédits de fidélité diminuent le montant (avant la passerelle)
        $creditsAvailable = \App\Services\Referral::available($user);
        $creditApplied = min($creditsAvailable, max(0, $amount - 1)); // jamais 0 FCFA, 1 FCFA minimum
        $amountAfterCredit = $amount - $creditApplied;

        $reference = 'DESBY-SUB-' . strtoupper(\Illuminate\Support\Str::random(20));

        // Créer la transaction locale d'abord (les crédits lui sont rattachés)
        $transaction = PaymentTransaction::create([
            'user_id' => $user->id,
            'subscription_plan' => $plan,
            'amount' => $amountAfterCredit,
            'discount_percent' => $discountPercent,
            'original_amount' => $originalAmount,
            'reference' => $reference,
            'status' => 'pending',
        ]);

        // Initialiser auprès de Genius Pay (montant déjà remisé)
        $paymentData = $this->geniusPayService->initiatePayment([
            'amount' => $amountAfterCredit,
            'description' => "Abonnement Desby " . $planModel->name . ($user->role === 'client' ? ' - Client ' : ' - Artisan ') . $user->first_name . " " . $user->last_name
                . ($discountPercent ? " (-{$discountPercent}% fidélité)" : '') . ($creditApplied ? " (-{$creditApplied} FCFA parrainage)" : ''),
            'currency' => 'XOF',
        ]);

        if (!$paymentData || !isset($paymentData['data']['checkout_url'])) {
            $transaction->delete(); // aucune donnée conservée si la passerelle est injoignable

            return response()->json([
                'message' => "La passerelle de paiement Genius Pay n'est pas joignable pour le moment (réseau). Veuillez réessayer dans quelques instants.",
                'error' => 'gateway_unreachable',
            ], 503);
        }

        // Consommer les crédits utilisés (libérés si le paiement échoue — voir webhook)
        if ($creditApplied > 0) {
            \App\Services\Referral::consume($user, $creditApplied, $transaction);
        }

        $transaction->update(['payment_id' => $paymentData['data']['payment_id'] ?? null]);

        return response()->json([
            'checkout_url' => $paymentData['data']['checkout_url'],
            'reference' => $reference,
            'amount' => $amountAfterCredit,
            'discount_percent' => $discountPercent,
            'referral_credit_applied' => $creditApplied,
        ]);
    }

    /**
     * Payer une intervention : les fonds sont bloqués (escrow) jusqu'à validation du client.
     */
    public function payBooking(Request $request, Booking $booking)
    {
        $user = $request->user();

        if ((int) $booking->client_id !== (int) $user->id) {
            return response()->json(['message' => 'Seul le client de cette réservation peut payer.'], 403);
        }

        if (!in_array($booking->status, ['en_cours', 'terminee'], true)) {
            return response()->json(['message' => 'Le paiement n\'est possible qu\'après le démarrage de l\'intervention par le technicien.'], 422);
        }

        // Solde autorisé quand un acompte a été versé (fonds partiels) ; sinon, seul un état « sans paiement » permet de payer
        $isHeld = $booking->escrow_status === 'held';
        $done = in_array($booking->escrow_status, ['disputed', 'released', 'refunded'], true);
        if (!$isHeld && $booking->escrow_status !== 'none') {
            return response()->json(['message' => 'Cette intervention est déjà réglée ou en cours de litige.'], 422);
        }
        if ($done) {
            return response()->json(['message' => 'Cette intervention est déjà réglée ou en litige.'], 422);
        }

        $deposit = (int) ($booking->deposit_amount ?? 0);
        $total = (int) ($booking->final_price ?? $booking->estimated_price ?? 0);
        $amount = max(0, $total - $deposit);
        if ($amount < 100) {
            return response()->json(['message' => $deposit > 0 ? 'Cette intervention est déjà entièrement réglée. Activez la validation du client pour libérer les fonds.' : 'Le montant de l\'intervention est invalide.'], 422);
        }

        $reference = 'DESBY-BOOK-' . strtoupper(\Illuminate\Support\Str::random(20));

        $paymentData = $this->geniusPayService->initiatePayment([
            'amount' => $amount,
            'description' => 'Intervention Desby #' . $booking->id . ' - ' . ($booking->category?->name ?: 'Prestation'),
            'currency' => 'XOF',
        ]);

        if (!$paymentData || !isset($paymentData['data']['checkout_url'])) {
            return response()->json(['message' => 'Impossible de contacter la passerelle de paiement. Réessayez plus tard.'], 500);
        }

        PaymentTransaction::create([
            'user_id' => $user->id,
            'booking_id' => $booking->id,
            'subscription_plan' => null,
            'kind' => 'booking',
            'amount' => $amount,
            'discount_percent' => 0,
            'reference' => $reference,
            'status' => 'pending',
            'payment_id' => $paymentData['data']['payment_id'] ?? null,
        ]);

        return response()->json([
            'checkout_url' => $paymentData['data']['checkout_url'],
            'reference' => $reference,
            'amount' => $amount,
        ]);
    }

    /**
     * Callback / Webhook asynchrone reçu de Genius Pay
     */
    public function webhook(Request $request)
    {
        // Signature Genius Pay : HMAC-SHA256 de « timestamp.corps » dans X-Webhook-Signature, horodatage dans X-Webhook-Timestamp.
        // Obligatoire inconditionnellement : sans secret, n'importe qui pourrait simuler un paiement réussi.
        $secret = (string) config('services.geniuspay.webhook_secret');
        if ($secret === '') {
            if (!app()->environment('testing')) {
                Log::error('GENIUS_PAY_WEBHOOK_SECRET manquant : webhook refusé. Configurez le secret dans .env.');
            }
            return response()->json(['message' => 'Webhook non configuré.'], 503);
        }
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

        // Log minimal : jamais le payload complet (données de paiement, PII)
        Log::info('Webhook Genius Pay reçu', ['event' => $request->input('event') ?? $request->header('X-Webhook-Event')]);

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
                'invoice_number' => 'DESBY-' . now()->format('Y') . '-' . str_pad((string) $transaction->id, 6, '0', STR_PAD_LEFT),
                'paid_at' => now(),
                'method' => $payloadData['method'] ?? 'Mobile Money',
            ]);

            // Programme de parrainage : 1 000 FCFA au parrain si c'est le premier achat du filleul
            \App\Services\Referral::mintFor($transaction);

            if ($transaction->booking_id) {
                // Escrow : un paiement rattaché à une réservation passe les fonds en « bloqués »
                $booking = Booking::find($transaction->booking_id);
                if ($booking && $booking->escrow_status === 'none') {
                    $booking->update(['escrow_status' => 'held', 'paid_at' => now()]);

                    Notifier::send($booking->client, 'booking.escrow', 'Paiement sécurisé',
                        'Votre paiement pour l\'intervention #' . $booking->id . ' est bloqué en séquestre. Il sera versé au technicien après votre validation.',
                        '/dashboard/bookings');
                    Notifier::send($booking->artisan, 'booking.escrow', 'Paiement sécurisé reçu',
                        'Le client a réglé l\'intervention #' . $booking->id . '. Les fonds seront libérés après validation du client.',
                        '/artisan/dashboard/bookings');
                }

                if ($booking && $transaction->kind === 'deposit') {
                    $booking->increment('deposit_amount', $transaction->amount);
                }

                Log::info("Paiement escrow enregistré pour la réservation {$booking?->id}.");
            } elseif ($transaction->subscription_plan) {
                // Fonctionnalités et durée définies par l'administrateur dans la table `plans`
                $plan = $transaction->subscription_plan;
                $planModel = Plan::where('code', $plan)->first();
                $features = $planModel ? $planModel->features() : [];
                $days = (int) ($planModel->duration_days ?? 30);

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
            }

            // Tutoriel : débloquer après paiement 
            if ($transaction->kind === 'tutorial' && $transaction->tutorial_id) {
                $purchase = \App\Models\TutorialPurchase::where('payment_reference', $transaction->reference)->first();
                if ($purchase) {
                    $purchase->update(['status' => 'completed', 'paid_at' => now()]);
                }
                \App\Models\Tutorial::where('id', $transaction->tutorial_id)->increment('purchase_count');
                Notifier::send(User::find($transaction->user_id), 'tutorial.purchase', 'Tutoriel débloqué',
                    \App\Models\Tutorial::find($transaction->tutorial_id)?->title . ' est maintenant disponible dans votre bibliothèque.',
                    User::find($transaction->user_id)?->role === 'client' ? '/dashboard/tutorials' : '/artisan/dashboard/tutorials');
                Log::info("Tutoriel {$transaction->tutorial_id} débloqué pour l'utilisateur ID: {$transaction->user_id}.");
            }
        } elseif (in_array($event, ['payment.failed', 'payment.cancelled', 'payment.expired'], true)) {
            $transaction->update([
                'status' => 'failed',
                'payment_id' => $paymentId ?? $transaction->payment_id,
            ]);
            // Restituer les crédits de parrainage consommés
            \App\Services\Referral::restore($transaction);
            Log::info("La transaction {$reference} a échoué.");
        }

        return response()->json(['message' => 'OK']);
    }
}
