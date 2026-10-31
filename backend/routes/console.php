<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Expiration quotidienne des abonnements payants
Schedule::command('subscriptions:expire')->dailyAt('00:05');
Schedule::command('subscriptions:remind')->dailyAt('09:00');
Schedule::command('sanctum:prune-expired --hours=24')->daily();
