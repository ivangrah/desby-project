<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Catalogue de tutoriels vidéo publiés par des artisans vérifiés sur le « Marché des tutos »
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tutorials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('artisan_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('title', 180);
            $table->text('description');
            $table->string('video_path');          // chemin relatif disque local
            $table->string('thumbnail_path')->nullable();
            $table->unsignedBigInteger('price');   // FCFA (0 = gratuit)
            $table->unsignedBigInteger('purchase_count')->default(0);
            $table->decimal('rating', 3, 2)->nullable();
            $table->string('status', 20)->default('draft'); // draft|published|rejected
            $table->text('rejection_reason')->nullable();
            $table->timestamps();
            $table->index(['status', 'category_id']);
        });

        Schema::create('tutorial_purchases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('tutorial_id')->constrained('tutorials')->cascadeOnDelete();
            $table->unsignedBigInteger('amount');
            $table->unsignedBigInteger('platform_fee')->default(0); // 20 % versé à Desby
            $table->unsignedBigInteger('artisan_amount')->default(0);
            $table->string('status', 20)->default('pending'); // pending|completed|refunded
            $table->string('payment_reference')->unique();
            $table->unsignedBigInteger('transaction_id')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'tutorial_id']);
        });

        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->foreignId('tutorial_id')->nullable()->constrained('tutorials')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tutorial_purchases');
        Schema::dropIfExists('tutorials');
        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->dropColumn('tutorial_id');
        });
    }
};
