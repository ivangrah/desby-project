<?php

namespace App\Console\Commands;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Services\Notifier;
use Illuminate\Console\Command;

class RemindSubscriptions extends Command
{
    protected $signature = 'subscriptions:remind';
    protected $description = "Prévient les abonnés payants dont la formule expire dans moins de 3 jours";

    public function handle(): int
    {
        $count = 0;
        Subscription::where('status', 'active')
            ->whereIn('plan', Plan::where('price', '>', 0)->pluck('code'))
            ->whereBetween('expires_at', [now(), now()->addDays(3)])
            ->whereNull('reminded_at')
            ->get()
            ->each(function (Subscription $sub) use (&$count) {
                $user = User::find($sub->user_id);
                $plan = Plan::where('code', $sub->plan)->first();
                $days = max(1, (int) ceil(now()->floatDiffInDays($sub->expires_at, false)));
                $msg = $sub->cancelled_at
                    ? "Votre formule {$plan->name} se termine dans {$days} jour(s) et ne sera pas renouvelée."
                    : "Votre formule {$plan->name} expire dans {$days} jour(s). Renouvelez-la pour ne rien perdre de vos avantages.";
                Notifier::send($user, 'subscription.reminder', 'Votre abonnement arrive à échéance', $msg, $user?->role === 'client' ? '/dashboard/subscription' : '/artisan/dashboard/subscription');
                $sub->update(['reminded_at' => now()]);
                $count++;
            });

        $this->info("{$count} rappel(s) envoyé(s).");
        return self::SUCCESS;
    }
}
