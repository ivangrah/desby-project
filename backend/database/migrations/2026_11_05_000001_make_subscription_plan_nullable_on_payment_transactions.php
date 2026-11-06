<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Paiement d'une intervention (escrow) : la transaction n'est pas rattachée à
// une formule d'abonnement, la colonne doit donc accepter NULL.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->string('subscription_plan')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->string('subscription_plan')->nullable(false)->change();
        });
    }
};
