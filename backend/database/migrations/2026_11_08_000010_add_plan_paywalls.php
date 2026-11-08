<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Feature-gate plans payants : la carte Desby / le poster CV sont réservés aux plans Pro/Premium
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->boolean('desby_card')->default(false)->after('guarantee');
            $table->boolean('poster_profile')->default(false)->after('desby_card');
        });

        // Activer pour les plans payants existants (Premium / Pro côté technicien, Premium côté client)
        \DB::table('plans')->whereIn('code', ['premium', 'pro'])->update(['desby_card' => true, 'poster_profile' => true]);
        \DB::table('plans')->where('code', 'client_premium')->update(['desby_card' => true, 'poster_profile' => true]);
    }

    public function down(): void
    {
        Schema::table('plans', fn (Blueprint $table) => $table->dropColumn(['desby_card', 'poster_profile']));
    }
};
