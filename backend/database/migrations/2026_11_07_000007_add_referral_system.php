<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

// Programme de parrainage : code unique par utilisateur, registre des crédits, rattachement du filleul
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('referral_code', 6)->nullable()->unique()->after('city');
            $table->foreignId('referred_by_id')->nullable()->after('referral_code')->constrained('users')->nullOnDelete();
        });

        // Rétro-génération des codes pour les comptes existants
        foreach (DB::table('users')->whereNull('referral_code')->select('id')->cursor() as $row) {
            do {
                $code = strtoupper(substr(str_shuffle('ABCDEFGHJKLMNPQRSTUVWXYZ23456789'), 0, 6));
            } while (DB::table('users')->where('referral_code', $code)->exists());
            DB::table('users')->where('id', $row->id)->update(['referral_code' => $code]);
        }

        Schema::create('referral_credits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();       // le parrain
            $table->foreignId('source_user_id')->nullable()->constrained('users')->nullOnDelete(); // le filleul
            $table->unsignedInteger('amount'); // FCFA
            $table->string('reason', 20)->default('subscription'); // subscription | booking
            $table->foreignId('source_payment_id')->nullable()->constrained('payment_transactions')->nullOnDelete();
            $table->boolean('consumed')->default(false);
            $table->timestamp('consumed_at')->nullable();
            $table->foreignId('consumed_payment_id')->nullable()->constrained('payment_transactions')->nullOnDelete();
            $table->timestamps();

            $table->index(['user_id', 'consumed']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referral_credits');
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('referred_by_id');
            $table->dropColumn('referral_code');
        });
    }
};
