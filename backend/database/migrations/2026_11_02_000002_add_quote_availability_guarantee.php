<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// 3 fonctionnalités : devis détaillé (lignes chiffrées sur un message),
// disponibilité en direct d'un technicien, garantie 30 jours d'une offre
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            // Lignes du devis : [{label, qty, unit_price}] — le total est recalculé côté serveur
            $table->json('quote_items')->nullable()->after('offer_status');
        });

        Schema::table('artisan_profiles', function (Blueprint $table) {
            $table->boolean('available_now')->default(true)->after('boosted_until');
        });

        Schema::table('plans', function (Blueprint $table) {
            $table->boolean('guarantee')->default(false)->after('priority_support');
        });

        // Fidélisation : remise appliquée sur un paiement d'abonnement client
        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->unsignedTinyInteger('discount_percent')->default(0)->after('amount');
            $table->unsignedInteger('original_amount')->nullable()->after('discount_percent');
        });
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->dropColumn('quote_items');
        });

        Schema::table('artisan_profiles', function (Blueprint $table) {
            $table->dropColumn('available_now');
        });

        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn('guarantee');
        });

        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->dropColumn(['discount_percent', 'original_amount']);
        });
    }
};
