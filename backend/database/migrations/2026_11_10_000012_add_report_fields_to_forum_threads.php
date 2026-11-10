<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Signalement des sujets de forum (modération par l'équipe Desby)
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('forum_threads', function (Blueprint $table) {
            $table->boolean('is_reported')->default(false)->after('locked');
            $table->string('report_reason')->nullable()->after('is_reported');
        });
    }

    public function down(): void
    {
        Schema::table('forum_threads', function (Blueprint $table) {
            $table->dropColumn(['is_reported', 'report_reason']);
        });
    }
};
