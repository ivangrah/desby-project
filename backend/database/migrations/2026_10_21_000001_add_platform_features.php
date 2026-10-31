<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Fonctionnalités ajoutées : photos (avatar en text), vues de profil, boost, signalement d'avis
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->text('avatar')->nullable()->change();
        });

        Schema::table('artisan_profiles', function (Blueprint $table) {
            $table->unsignedInteger('views_count')->default(0)->after('total_bookings');
            $table->timestamp('boosted_until')->nullable()->after('views_count');
        });

        Schema::table('subscriptions', function (Blueprint $table) {
            $table->unsignedInteger('boosts_used')->default(0)->after('features');
        });

        Schema::table('reviews', function (Blueprint $table) {
            $table->string('report_reason')->nullable()->after('is_reported');
        });
    }

    public function down(): void
    {
        Schema::table('reviews', fn (Blueprint $t) => $t->dropColumn('report_reason'));
        Schema::table('subscriptions', fn (Blueprint $t) => $t->dropColumn('boosts_used'));
        Schema::table('artisan_profiles', fn (Blueprint $t) => $t->dropColumn(['views_count', 'boosted_until']));
    }
};
