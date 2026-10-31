<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Migration pour les avis et évaluations
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained()->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('artisan_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedTinyInteger('rating'); // Note globale 1-5
            $table->unsignedTinyInteger('punctuality_rating')->nullable(); // Ponctualité
            $table->unsignedTinyInteger('quality_rating')->nullable(); // Qualité du travail
            $table->unsignedTinyInteger('value_rating')->nullable(); // Rapport qualité-prix
            $table->unsignedTinyInteger('communication_rating')->nullable(); // Communication
            $table->text('comment')->nullable();
            $table->text('artisan_reply')->nullable(); // Réponse de l'artisan
            $table->boolean('is_reported')->default(false);
            $table->boolean('is_visible')->default(true);
            $table->timestamps();

            $table->unique('booking_id'); // Un seul avis par réservation
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
    }
};
