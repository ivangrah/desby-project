<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Tracking d'arrivée « style VTC » : position de l'artisan et ETA vers le client
// pendant une intervention en cours.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->unsignedSmallInteger('eta_minutes')->nullable()->after('started_at');
            $table->decimal('artisan_latitude', 10, 8)->nullable()->after('eta_minutes');
            $table->decimal('artisan_longitude', 11, 8)->nullable()->after('artisan_latitude');
            $table->boolean('tracking_active')->default(false)->after('artisan_longitude');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn(['eta_minutes', 'artisan_latitude', 'artisan_longitude', 'tracking_active']);
        });
    }
};
