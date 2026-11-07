<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Notation du client par le technicien après une intervention terminée (bidirectionnelle, usage interne)
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('client_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('reviewer_id')->constrained('users')->cascadeOnDelete(); // le technicien
            $table->foreignId('reviewed_id')->constrained('users')->cascadeOnDelete(); // le client
            $table->unsignedTinyInteger('rating'); // 1-5 : ponctualité / sérieux global
            $table->text('comment')->nullable();
            $table->timestamps();

            $table->index('reviewed_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_reviews');
    }
};
