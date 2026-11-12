<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\PaymentTransaction;
use Illuminate\Http\Request;

// Acompte 50 % : le client verse une moitié avant l'intervention, le solde à la validation des travaux
class DepositController extends Controller
{
    public function payDeposit(Request $request, Booking $booking)
    {
        $user = $request->user();

        if ((int) $booking->client_id !== (int) $user->id) {
            return response()->json(['message' => 'Seul le client de cette réservation peut payer l\'acompte.'], 403);
        }
        if (!in_array($booking->status, ['en_cours', 'terminee'], true)) {
            return response()->json(['message' => "L'acompte n'est versable qu'après le démarrage de l'intervention par le technicien."], 422);
        }
        if ((int) ($booking->deposit_amount ?? 0) > 0) {
            return response()->json(['message' => "L'acompte est déjà versé."], 422);
        }

        $total = (int) ($booking->final_price ?? $booking->estimated_price ?? 0);
        $deposit = (int) round($total * 0.5);
        if ($deposit < 100) {
            return response()->json(['message' => 'Le montant total de l\'intervention est invalide. Demandez au technicien de préciser le tarif.'], 422);
        }

        $reference = 'DESBY-DEP-' . strtoupper(\Illuminate\Support\Str::random(20));
        $booking_id = $booking->id;

        // Transaction locale AVANT la passerelle
        $transaction = PaymentTransaction::create([
            'user_id' => $user->id,
            'booking_id' => $booking_id,
            'subscription_plan' => null,
            'kind' => 'deposit',
            'amount' => $deposit,
            'discount_percent' => 0,
            'reference' => $reference,
            'status' => 'pending',
        ]);

        $paymentData = app(\App\Services\GeniusPayService::class)->initiatePayment([
            'amount' => $deposit,
            'description' => "Acompte 50% Intervention Desby #{$booking->id} - " . ($booking->category?->name ?: 'Prestation'),
            'currency' => 'XOF',
        ]);

        if (!$paymentData || !isset($paymentData['data']['checkout_url'])) {
            $transaction->delete();

            return response()->json([
                'message' => "La passerelle de paiement Genius Pay n'est pas joignable pour le moment. Veuillez réessayer.",
                'error' => 'gateway_unreachable',
            ], 503);
        }

        $transaction->update(['payment_id' => $paymentData['data']['payment_id'] ?? null]);

        return response()->json([
            'checkout_url' => $paymentData['data']['checkout_url'],
            'reference' => $reference,
            'amount' => $deposit,
            'type' => 'deposit',
        ]);
    }
}
