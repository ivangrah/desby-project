<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Négociation de prix dans la messagerie : un message peut porter une offre (montant + statut) liée à une réservation
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->string('type', 20)->default('text')->change();   // text, image, file, offer
            $table->unsignedInteger('offer_amount')->nullable()->after('file_url');
            $table->string('offer_status', 20)->nullable()->after('offer_amount'); // pending, accepted, declined
            $table->foreignId('booking_id')->nullable()->after('offer_status')->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->dropConstrainedForeignId('booking_id');
            $table->dropColumn(['offer_amount', 'offer_status']);
        });
    }
};
