<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Table pivot artisan-catégorie
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('artisan_category', function (Blueprint $table) {
            $table->foreignId('artisan_profile_id')->constrained()->cascadeOnDelete();
            $table->foreignId('category_id')->constrained()->cascadeOnDelete();
            $table->primary(['artisan_profile_id', 'category_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('artisan_category');
    }
};
