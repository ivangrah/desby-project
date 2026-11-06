<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Garantie « Satisfait ou Refait » : une réservation peut être contestée (dispute)
// puis résolue par la plateforme (remboursement ou reprise à ses frais).
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->foreignId('parent_booking_id')->nullable()->after('final_price')
                ->constrained('bookings')->nullOnDelete();
            $table->boolean('guarantee_claimed')->default(false)->after('tracking_active');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropForeign(['parent_booking_id']);
            $table->dropColumn(['parent_booking_id', 'guarantee_claimed']);
        });
    }
};
