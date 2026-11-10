<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Droit "Appels vidéo" : réservé aux formules Pro / Premium (top tier)
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->boolean('video_calls')->default(false)->after('poster_profile');
        });

        DB::table('plans')->whereIn('code', ['pro', 'client_premium'])->update(['video_calls' => true]);
    }

    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn('video_calls');
        });
    }
};
