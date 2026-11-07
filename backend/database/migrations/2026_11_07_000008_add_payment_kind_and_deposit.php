<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Acompte 50 % : type de paiement (subscription | booking | deposit) et montant déjà versé sur la réservation
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->string('kind', 20)->default('subscription')->after('subscription_plan');
        });
        \DB::table('payment_transactions')->whereNotNull('booking_id')->update(['kind' => 'booking']);

        Schema::table('bookings', function (Blueprint $table) {
            $table->integer('deposit_amount')->default(0)->after('final_price');
        });
    }

    public function down(): void
    {
        Schema::table('payment_transactions', fn (Blueprint $table) => $table->dropColumn('kind'));
        Schema::table('bookings', fn (Blueprint $table) => $table->dropColumn('deposit_amount'));
    }
};
