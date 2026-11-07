<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\PaymentTransaction;
use App\Models\Review;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

// Export et suppression de compte (RGPD)
class AccountController extends Controller
{
    // Export complet des données personnelles de l'utilisateur connecté (JSON)
    public function export(Request $request)
    {
        $user = $request->user();

        $asClient = strtolower($user->role) === 'client';
        $bookings = Booking::where('client_id', $user->id)->orWhere('artisan_id', $user->id)->with('category:id,name')->latest()->get();

        return response()->json([
            'exported_at' => now()->toISOString(),
            'export_notice' => 'Export Desby au format machine (JSON). Les données de conversations sont partiellement masquées par souci de confidentialité vis-à-vis des autres participants.',
            'account' => [
                'id' => $user->id,
                'role' => $user->role,
                'first_name' => $user->first_name,
                'last_name' => $user->last_name,
                'email' => $user->email,
                'phone' => $user->phone,
                'city' => $user->city,
                'kyc_status' => $user->kyc_status,
                'member_since' => $user->created_at?->toISOString(),
            ],
            'bookings' => $bookings->map(fn ($b) => [
                'id' => $b->id,
                'role_in_booking' => (int) $b->client_id === (int) $user->id ? 'client' : 'artisan',
                'category' => $b->category?->name,
                'status' => $b->status,
                'description' => $b->description,
                'address' => $b->address,
                'scheduled_at' => $b->scheduled_at?->toISOString(),
                'estimated_price' => $b->estimated_price,
                'final_price' => $b->final_price,
                'deposit_amount' => $b->deposit_amount,
                'escrow_status' => $b->escrow_status,
            ]),
            'transactions' => PaymentTransaction::where('user_id', $user->id)->latest()->get()->map(fn ($t) => [
                'reference' => $t->reference,
                'kind' => $t->kind,
                'amount' => $t->amount,
                'status' => $t->status,
                'paid_at' => $t->paid_at?->toISOString(),
            ]),
            'subscriptions' => Subscription::where('user_id', $user->id)->get(['plan', 'status', 'started_at', 'expires_at', 'cancelled_at']),
            'reviews_written' => Review::where('client_id', $user->id)->latest()->get(['rating', 'comment', 'created_at']),
            'reviews_received' => Review::where('artisan_id', $user->id)->latest()->get(['rating', 'comment', 'created_at']),
            'messages_sent' => \App\Models\Message::where('sender_id', $user->id)->count(),
        ]);
    }

    // Suppression du compte : les données comptables (paiements, litiges en cours) sont anonymisées et conservées pour l'escrow
    public function destroy(Request $request)
    {
        $user = $request->user();

        $request->validate([
            'password' => ['required', 'string'],
        ]);

        if (!Hash::check($request->input('password'), $user->password)) {
            return response()->json(['message' => 'Mot de passe incorrect. La suppression est annulée.'], 422);
        }

        $emailForAudit = $user->email;

        // Anonymisation (conservation des écritures pour la traçabilité escrow/paiements)
        $user->forceFill([
            'first_name' => 'Compte',
            'last_name' => 'supprimé',
            'email' => 'deleted-' . $user->id . '-' . substr(hash('sha256', $emailForAudit), 0, 8) . '@anonymized.local',
            'phone' => 'SUP-' . str_pad((string) $user->id, 8, '0', STR_PAD_LEFT),
            'avatar' => null,
            'city' => null,
            'is_verified' => false,
            'kyc_status' => 'none',
            'suspended_at' => now(),
            'suspension_reason' => 'Compte supprimé à la demande de l\'utilisateur',
        ])->save();

        // Le profil technicien disparaît des recherches (les avis/travaux restent attribués anonymement)
        $user->artisanProfile?->update(['is_approved' => false, 'verification_status' => 'pending']);

        // Déconnexion de toutes les sessions
        $user->tokens()->delete();

        \App\Services\Audit::log('account.delete', 'user', $user->id, ['email_hash' => substr(hash('sha256', $emailForAudit), 0, 16)]);

        return response()->json(['message' => 'Votre compte a été supprimé. Vos données personnelles ont été anonymisées.']);
    }
}
