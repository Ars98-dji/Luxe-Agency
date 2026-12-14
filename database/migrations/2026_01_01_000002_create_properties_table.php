<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('properties', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('reference', 20)->unique();
            $table->string('slug')->unique();
            $table->json('title');
            $table->json('description')->nullable();
            $table->string('type', 20);           // villa, apartment, house, studio, office, land
            $table->string('transaction', 10);    // rent, sale
            $table->string('status', 20)->default('available'); // draft, available, rented, sold
            $table->unsignedBigInteger('price');  // XOF, monthly when transaction = rent
            $table->string('city', 80);
            $table->string('district', 120)->nullable();
            $table->string('address')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->unsignedInteger('surface');   // m²
            $table->unsignedTinyInteger('bedrooms')->default(0);
            $table->unsignedTinyInteger('bathrooms')->default(0);
            $table->unsignedSmallInteger('year_built')->nullable();
            $table->boolean('furnished')->default(false);
            $table->json('features')->nullable();
            $table->boolean('is_featured')->default(false);
            $table->unsignedInteger('views_count')->default(0);
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'transaction', 'city']);
            $table->index('price');
        });

        Schema::create('property_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->string('path');
            $table->unsignedSmallInteger('position')->default(0);
            $table->boolean('is_seed')->default(false);
            $table->timestamps();
        });

        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->json('name');
            $table->string('type', 20);            // living, bedroom, kitchen, bathroom, office, dining
            $table->decimal('width', 5, 2);         // metres (x axis)
            $table->decimal('length', 5, 2);        // metres (z axis)
            $table->decimal('height', 4, 2)->default(2.8);
            $table->string('floor', 20)->default('wood'); // wood, tile, marble, concrete
            $table->string('wall_color', 7)->default('#EEEAE2');
            $table->string('window_wall', 1)->default('n'); // n, s, e, w
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rooms');
        Schema::dropIfExists('property_images');
        Schema::dropIfExists('properties');
    }
};
