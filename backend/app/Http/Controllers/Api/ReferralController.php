<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ReferralCredit;
use App\Models\User;
use Illuminate\Http\Request;

// « Parrainage » : mon code, mes crédits, mes filleuls
class ReferralController extends Controller
{
    public function me(Request $request)
    {
        if (!\App\Services\Referral::enabled()) {
            return response()->json(['message' => 'Le parrainage est temporairement désactivé.'], 404);
        }
        $user = $request->user();
        if (!$user->referral_code) {
            // Filet : générer un code si absent (comptes anciens)
            $user->update(['referral_code' => \App\Services\Referral::generateCode()]);
            $user->refresh();
        }

        $invited = User::where('referred_by_id', $user->id)->count();
        $credits = ReferralCredit::where('user_id', $user->id)->get();
        $available = (int) $credits->where('consumed', false)->sum('amount');
        $earned = (int) $credits->sum('amount');

        return response()->json([
            'code' => $user->referral_code,
            'invited' => $invited,
            'activated' => $credits->count(),
            'available' => $available,
            'earned_total' => $earned,
            'credit_per_invite' => \App\Services\Referral::CREDIT,
        ]);
    }
}
