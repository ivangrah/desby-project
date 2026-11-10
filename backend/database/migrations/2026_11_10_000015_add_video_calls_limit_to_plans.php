<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Quota d'appels vidéo par mois (null = illimité si l'offre donne droit aux appels ;
// 0 = non inclus). Permet de différencier « Plus » (2/mois) de « Premium/VIP » (illimités).
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->unsignedInteger('video_calls_limit')->nullable()->after('video_calls');
        });

        // Essentiel : vidéo non incluse · Plus : 2/mois · Premium & Pro technique : illimités
        DB::table('plans')->where('code', 'client_free')->update(['video_calls' => false, 'video_calls_limit' => 0]);
        DB::table('plans')->where('code', 'client_plus')->update(['video_calls' => true, 'video_calls_limit' => 2]);
        DB::table('plans')->whereNull('video_calls_limit')->where('video_calls', true)->update(['video_calls_limit' => null]);
    }

    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn('video_calls_limit');
        });
    }
};
