<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Enrichissement du portfolio : infos de chantier, mise en avant, statistiques
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('portfolios', function (Blueprint $table) {
            $table->string('client_name')->nullable()->after('description');   // « Pour M. Koné »
            $table->string('location')->nullable()->after('client_name');      // Ville du chantier
            $table->smallInteger('year')->nullable()->after('location');       // Année de réalisation
            $table->boolean('is_featured')->default(false)->after('category_id'); // Coup de cœur
            $table->unsignedInteger('views_count')->default(0)->after('is_featured'); // Vues publiques
        });
    }

    public function down(): void
    {
        Schema::table('portfolios', function (Blueprint $table) {
            $table->dropColumn(['client_name', 'location', 'year', 'is_featured', 'views_count']);
        });
    }
};
