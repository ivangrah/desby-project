<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Contacts de confiance : créés automatiquement (dans les deux sens) quand un marché est conclu ET que le client a noté l'artisan
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('contact_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedInteger('deals_count')->default(1);
            $table->timestamp('last_deal_at')->nullable();
            $table->foreignId('last_booking_id')->nullable()->constrained('bookings')->nullOnDelete();
            $table->timestamps();
            $table->unique(['user_id', 'contact_id']);
        });

        // Reprise de l'existant : tous les marchés déjà conclus et notés
        $pairs = DB::table('reviews')->join('bookings', 'bookings.id', '=', 'reviews.booking_id')
            ->where('bookings.status', 'terminee')
            ->selectRaw('bookings.client_id, bookings.artisan_id, count(*) as deals, max(reviews.created_at) as last_at, max(bookings.id) as last_booking')
            ->groupBy('bookings.client_id', 'bookings.artisan_id')->get();

        $now = now();
        foreach ($pairs as $p) {
            foreach ([[$p->client_id, $p->artisan_id], [$p->artisan_id, $p->client_id]] as [$owner, $other]) {
                DB::table('contacts')->insert([
                    'user_id' => $owner, 'contact_id' => $other, 'deals_count' => $p->deals,
                    'last_deal_at' => $p->last_at, 'last_booking_id' => $p->last_booking, 'created_at' => $now, 'updated_at' => $now,
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('contacts');
    }
};
