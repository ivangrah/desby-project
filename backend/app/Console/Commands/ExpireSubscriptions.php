<?php

namespace App\Console\Commands;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Notifier;
use Illuminate\Console\Command;

class ExpireSubscriptions extends Command
{
    protected $signature = 'subscriptions:expire';
    protected $description = 'Repasse en plan gratuit les abonnements payants arrivés à échéance';

    public function handle(): int
    {
        $count = 0;
        Subscription::where('status', 'active')
            ->whereIn('plan', Plan::where('price', '>', 0)->pluck('code'))
            ->where('expires_at', '<=', now())
            ->get()
            ->each(function (Subscription $sub) use (&$count) {
                $old = Plan::where('code', $sub->plan)->first();
                $user = User::find($sub->user_id);
                $free = Plan::where('audience', $old->audience ?? 'artisan')->where('is_default', true)->first();
                $sub->update([
                    'plan' => $free->code ?? 'free',
                    'status' => 'active',
                    'expires_at' => now()->addYears(10),
                    'cancelled_at' => null,
                    'reminded_at' => null,
                    'features' => $free ? $free->features() : [],
                    'boosts_used' => 0,
                ]);
                Notifier::send($user, 'subscription.expired', 'Abonnement terminé',
                    "Votre formule " . ($old->name ?? '') . " est arrivée à échéance. Renouvelez-la pour retrouver vos avantages.",
                    $user?->role === 'client' ? '/dashboard/subscription' : '/artisan/dashboard/subscription');
                $count++;
            });

        $this->info("{$count} abonnement(s) expiré(s).");
        return self::SUCCESS;
    }
}
