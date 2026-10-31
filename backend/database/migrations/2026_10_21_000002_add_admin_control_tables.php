<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Pilotage par l'administrateur : réglages (mode maintenance), offres d'abonnement, annonces, journal d'audit, suspension
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->string('key')->primary();
            $table->text('value')->nullable();
            $table->timestamps();
        });

        Schema::create('plans', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->unsignedInteger('price')->default(0);          // FCFA
            $table->unsignedInteger('duration_days')->default(30);
            $table->unsignedInteger('portfolio_limit')->default(3);
            $table->unsignedInteger('boosts_count')->default(0);
            $table->boolean('badge')->default(false);
            $table->boolean('search_boost')->default(false);
            $table->boolean('analytics')->default(false);
            $table->boolean('priority_support')->default(false);
            $table->json('perks')->nullable();                      // lignes affichées sur la page des offres
            $table->boolean('is_popular')->default(false);
            $table->boolean('is_active')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_id')->constrained('users')->cascadeOnDelete();
            $table->string('title');
            $table->text('body');
            $table->enum('audience', ['all', 'clients', 'artisans', 'user'])->default('all');
            $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnDelete();
            $table->enum('level', ['info', 'success', 'warning'])->default('info');
            $table->boolean('is_banner')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamp('expires_at')->nullable();
            $table->unsignedInteger('recipients')->default(0);
            $table->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action');
            $table->string('target_type')->nullable();
            $table->unsignedBigInteger('target_id')->nullable();
            $table->json('meta')->nullable();
            $table->timestamps();
            $table->index('created_at');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('suspended_at')->nullable();
            $table->string('suspension_reason')->nullable();
        });

        Schema::table('subscriptions', function (Blueprint $table) {
            $table->string('plan', 50)->default('free')->change();   // plans personnalisés
        });

        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->string('invoice_number')->nullable()->unique()->after('reference');
            $table->string('method')->nullable()->after('status');
            $table->timestamp('paid_at')->nullable()->after('method');
        });

        // Plans de départ = ceux qui étaient auparavant codés en dur
        $now = now();
        DB::table('plans')->insert([
            [
                'code' => 'free', 'name' => 'Gratuit', 'description' => 'Pour débuter sans engagement.', 'price' => 0, 'duration_days' => 3650,
                'portfolio_limit' => 3, 'boosts_count' => 0, 'badge' => false, 'search_boost' => false, 'analytics' => false, 'priority_support' => false,
                'perks' => json_encode([
                    ['text' => 'Profil public standard', 'included' => true],
                    ['text' => '3 photos de réalisations', 'included' => true],
                    ['text' => 'Réception des demandes de réservation', 'included' => true],
                    ['text' => 'Badge Premium sur le profil', 'included' => false],
                    ['text' => 'Mise en avant dans la recherche', 'included' => false],
                    ['text' => 'Statistiques détaillées', 'included' => false],
                ], JSON_UNESCAPED_UNICODE),
                'is_popular' => false, 'is_active' => true, 'sort_order' => 1, 'created_at' => $now, 'updated_at' => $now,
            ],
            [
                'code' => 'premium', 'name' => 'Premium', 'description' => 'La formule recommandée pour développer votre clientèle.', 'price' => 5000, 'duration_days' => 30,
                'portfolio_limit' => 10, 'boosts_count' => 1, 'badge' => true, 'search_boost' => true, 'analytics' => false, 'priority_support' => false,
                'perks' => json_encode([
                    ['text' => 'Profil public enrichi', 'included' => true],
                    ['text' => '10 photos de réalisations', 'included' => true],
                    ['text' => 'Réception des demandes de réservation', 'included' => true],
                    ['text' => 'Badge Premium sur le profil', 'included' => true],
                    ['text' => 'Mise en avant dans la recherche + 1 boost par mois', 'included' => true],
                    ['text' => 'Statistiques détaillées', 'included' => false],
                ], JSON_UNESCAPED_UNICODE),
                'is_popular' => true, 'is_active' => true, 'sort_order' => 2, 'created_at' => $now, 'updated_at' => $now,
            ],
            [
                'code' => 'pro', 'name' => 'Pro', 'description' => 'Visibilité maximale et suivi complet de votre activité.', 'price' => 15000, 'duration_days' => 30,
                'portfolio_limit' => 100, 'boosts_count' => 5, 'badge' => true, 'search_boost' => true, 'analytics' => true, 'priority_support' => true,
                'perks' => json_encode([
                    ['text' => 'Profil public enrichi complet', 'included' => true],
                    ['text' => 'Portfolio étendu (100 réalisations)', 'included' => true],
                    ['text' => 'Réception des demandes de réservation', 'included' => true],
                    ['text' => 'Badge Pro sur le profil', 'included' => true],
                    ['text' => 'Mise en avant + 5 boosts par mois', 'included' => true],
                    ['text' => 'Statistiques détaillées et support prioritaire', 'included' => true],
                ], JSON_UNESCAPED_UNICODE),
                'is_popular' => false, 'is_active' => true, 'sort_order' => 3, 'created_at' => $now, 'updated_at' => $now,
            ],
        ]);

        DB::table('settings')->insert([
            ['key' => 'maintenance_enabled', 'value' => '0', 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'maintenance_message', 'value' => 'Desby est momentanément indisponible pour une opération de maintenance. Nous revenons très vite.', 'created_at' => $now, 'updated_at' => $now],
            ['key' => 'maintenance_eta', 'value' => '', 'created_at' => $now, 'updated_at' => $now],
        ]);
    }

    public function down(): void
    {
        Schema::table('payment_transactions', fn (Blueprint $t) => $t->dropColumn(['invoice_number', 'method', 'paid_at']));
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['suspended_at', 'suspension_reason']));
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('announcements');
        Schema::dropIfExists('plans');
        Schema::dropIfExists('settings');
    }
};
