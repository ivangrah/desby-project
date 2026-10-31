<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Abonnements pour les clients ET les artisans : colonne user_id, offres par public, limites clients, résiliation en fin de période
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->renameColumn('artisan_id', 'user_id');
        });
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->timestamp('cancelled_at')->nullable()->after('expires_at'); // résilié : avantages conservés jusqu'à expires_at
            $table->timestamp('reminded_at')->nullable()->after('cancelled_at'); // rappel d'échéance déjà envoyé
        });

        Schema::table('plans', function (Blueprint $table) {
            $table->enum('audience', ['artisan', 'client'])->default('artisan')->after('code');
            $table->unsignedInteger('favorites_limit')->nullable()->after('boosts_count'); // null = illimité
            $table->unsignedInteger('bookings_limit')->nullable()->after('favorites_limit'); // demandes ouvertes en même temps
            $table->unsignedInteger('offers_limit')->nullable()->after('bookings_limit');   // offres de prix par mois
            $table->boolean('is_default')->default(false)->after('is_active');               // offre gratuite de base de chaque public
        });

        DB::table('plans')->where('code', 'free')->update(['is_default' => true]);

        $now = now();
        $client = fn ($perks) => json_encode($perks, JSON_UNESCAPED_UNICODE);
        DB::table('plans')->insert([
            [
                'code' => 'client_free', 'audience' => 'client', 'name' => 'Essentiel', 'description' => 'Pour trouver et réserver un artisan en toute simplicité.',
                'price' => 0, 'duration_days' => 3650, 'portfolio_limit' => 1, 'boosts_count' => 0,
                'favorites_limit' => 5, 'bookings_limit' => 2, 'offers_limit' => 3,
                'badge' => false, 'search_boost' => false, 'analytics' => false, 'priority_support' => false,
                'perks' => $client([
                    ['text' => 'Recherche et réservation illimitées', 'included' => true],
                    ['text' => "Jusqu'à 5 artisans en favoris", 'included' => true],
                    ['text' => '2 demandes ouvertes en même temps', 'included' => true],
                    ['text' => '3 offres de prix par mois', 'included' => true],
                    ['text' => 'Badge « Client Premium » visible des artisans', 'included' => false],
                    ['text' => 'Support prioritaire', 'included' => false],
                ]),
                'is_popular' => false, 'is_active' => true, 'is_default' => true, 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now,
            ],
            [
                'code' => 'client_plus', 'audience' => 'client', 'name' => 'Plus', 'description' => 'Pour ceux qui font régulièrement appel à des artisans.',
                'price' => 1500, 'duration_days' => 30, 'portfolio_limit' => 1, 'boosts_count' => 0,
                'favorites_limit' => 25, 'bookings_limit' => 5, 'offers_limit' => 15,
                'badge' => true, 'search_boost' => false, 'analytics' => false, 'priority_support' => false,
                'perks' => $client([
                    ['text' => 'Recherche et réservation illimitées', 'included' => true],
                    ['text' => "Jusqu'à 25 artisans en favoris", 'included' => true],
                    ['text' => '5 demandes ouvertes en même temps', 'included' => true],
                    ['text' => '15 offres de prix par mois', 'included' => true],
                    ['text' => 'Badge « Client Premium » : les artisans vous répondent en priorité', 'included' => true],
                    ['text' => 'Support prioritaire', 'included' => false],
                ]),
                'is_popular' => true, 'is_active' => true, 'is_default' => false, 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now,
            ],
            [
                'code' => 'client_premium', 'audience' => 'client', 'name' => 'Premium', 'description' => 'Tout est illimité, avec un accompagnement prioritaire.',
                'price' => 4000, 'duration_days' => 30, 'portfolio_limit' => 1, 'boosts_count' => 0,
                'favorites_limit' => null, 'bookings_limit' => null, 'offers_limit' => null,
                'badge' => true, 'search_boost' => false, 'analytics' => false, 'priority_support' => true,
                'perks' => $client([
                    ['text' => 'Recherche et réservation illimitées', 'included' => true],
                    ['text' => 'Favoris illimités', 'included' => true],
                    ['text' => 'Demandes ouvertes illimitées', 'included' => true],
                    ['text' => 'Offres de prix illimitées', 'included' => true],
                    ['text' => 'Badge « Client Premium » : les artisans vous répondent en priorité', 'included' => true],
                    ['text' => 'Support prioritaire', 'included' => true],
                ]),
                'is_popular' => false, 'is_active' => true, 'is_default' => false, 'sort_order' => 3, 'created_at' => $now, 'updated_at' => $now,
            ],
        ]);
    }

    public function down(): void
    {
        DB::table('plans')->where('audience', 'client')->delete();
        Schema::table('plans', fn (Blueprint $t) => $t->dropColumn(['audience', 'favorites_limit', 'bookings_limit', 'offers_limit', 'is_default']));
        Schema::table('subscriptions', fn (Blueprint $t) => $t->dropColumn(['cancelled_at', 'reminded_at']));
        Schema::table('subscriptions', fn (Blueprint $t) => $t->renameColumn('user_id', 'artisan_id'));
    }
};
