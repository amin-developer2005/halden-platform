<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('orders', static function (Blueprint $table): void {
            $table->id();
            $table->string('order_number', 32)->unique();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('customer_name');
            // Guests are identified by email for order lookup; users by user_id.
            $table->string('guest_email')->nullable();
            $table->string('status', 30)->default('confirmed');
            $table->char('currency', 3)->default('USD');
            $table->unsignedBigInteger('subtotal_minor');
            $table->unsignedBigInteger('total_minor');
            $table->string('payment_gateway', 40);
            $table->string('payment_reference', 120)->nullable();
            $table->string('payment_status', 30);
            $table->string('payment_method', 60)->nullable();
            $table->timestamp('placed_at')->nullable();
            $table->timestamps();

            $table->index('guest_email');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
