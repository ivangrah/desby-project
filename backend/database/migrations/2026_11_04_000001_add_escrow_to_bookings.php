<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Escrow : le client règle la prestation via l'orchestrateur de paiement (GeniusPay),
// les fonds sont bloqués jusqu'à la validation du client — l'artisan n'est payé qu'à la release.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->string('escrow_status')->default('none')->after('final_price');
            $table->timestamp('paid_at')->nullable()->after('escrow_status');
            $table->timestamp('released_at')->nullable()->after('paid_at');
        });

        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->foreignId('booking_id')->nullable()->after('user_id')->constrained('bookings')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->dropForeign(['booking_id']);
            $table->dropColumn('booking_id');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn('escrow_status');
            $table->dropColumn('paid_at');
            $table->dropColumn('released_at');
        });
    }
};
