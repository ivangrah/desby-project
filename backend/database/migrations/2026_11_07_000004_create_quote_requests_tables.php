<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// « Demande de devis » publique : le client décrit son besoin, les techniciens répondent avec un prix
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quote_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 200);
            $table->text('description');
            $table->string('city', 100);
            $table->decimal('budget', 10, 2)->nullable(); // budget indicatif du client (facultatif)
            $table->date('desired_date')->nullable();
            $table->enum('status', ['open', 'closed', 'cancelled'])->default('open');
            $table->timestamps();

            $table->index(['status', 'category_id']);
            $table->index('user_id');
        });

        Schema::create('quote_responses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('quote_request_id')->constrained('quote_requests')->cascadeOnDelete();
            $table->foreignId('artisan_id')->constrained('users')->cascadeOnDelete();
            $table->decimal('amount', 10, 2)->nullable(); // estimation du technicien
            $table->text('message');
            $table->enum('status', ['pending', 'accepted', 'rejected'])->default('pending');
            $table->foreignId('booking_id')->nullable()->constrained()->nullOnDelete(); // réservation créée à l'acceptation
            $table->timestamps();

            $table->unique(['quote_request_id', 'artisan_id']); // un seul devis par technicien et par demande
            $table->index('artisan_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quote_responses');
        Schema::dropIfExists('quote_requests');
    }
};
