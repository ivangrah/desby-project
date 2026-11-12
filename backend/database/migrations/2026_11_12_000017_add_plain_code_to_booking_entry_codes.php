<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Code en clair : permet au client de voir son code de démarrage dans l'app (dashboard + notifications).
// Le hash reste l'autorité anti-triche ; le clair n'est exposé que via /bookings/{id}/entry-code/current.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('booking_entry_codes', function (Blueprint $table) {
            $table->string('plain_code', 6)->nullable()->after('code_hash');
        });
    }

    public function down(): void
    {
        Schema::table('booking_entry_codes', function (Blueprint $table) {
            $table->dropColumn('plain_code');
        });
    }
};
