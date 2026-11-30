<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', static function (Blueprint $table): void {
            $table->id();
            $table->string('sku', 40)->unique();
            $table->string('slug', 120)->unique();
            $table->string('name');
            $table->string('finish', 80);
            $table->text('description');
            $table->unsignedBigInteger('price_minor')->comment('Price in minor currency units (cents)');
            $table->char('currency', 3)->default('USD');
            $table->unsignedInteger('stock')->default(0);
            $table->string('image_path')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['is_active', 'slug']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
