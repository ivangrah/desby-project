<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Identifiant public unique de l'artisan (DB-XXXXXX), affiché sur la carte Desby et dans le QR code
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('artisan_profiles', function (Blueprint $table) {
            $table->string('public_id', 12)->nullable()->unique()->after('user_id');
        });

        // Rétro-génération pour les profils existants
        $rows = \DB::table('artisan_profiles')->whereNull('public_id')->orderBy('id')->get();
        foreach ($rows as $row) {
            do {
                $code = 'DB-' . strtoupper(bin2hex(random_bytes(4))); // 8 caractères hex → collisions quasi nulles
            } while (\DB::table('artisan_profiles')->where('public_id', $code)->exists());
            \DB::table('artisan_profiles')->where('id', $row->id)->update(['public_id' => $code]);
        }

        Schema::table('artisan_profiles', function (Blueprint $table) {
            $table->string('public_id', 12)->nullable(false)->change();
        });
    }

    public function down(): void
    {
        Schema::table('artisan_profiles', fn (Blueprint $table) => $table->dropColumn('public_id'));
    }
};
