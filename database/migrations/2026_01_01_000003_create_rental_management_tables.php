<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tenants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('full_name');
            $table->string('email')->nullable();
            $table->string('phone', 30);
            $table->string('profession')->nullable();
            $table->string('id_number', 60)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('leases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->date('start_date');
            $table->date('end_date')->nullable();
            $table->unsignedBigInteger('monthly_rent');
            $table->unsignedBigInteger('deposit')->default(0);
            $table->unsignedTinyInteger('payment_day')->default(5);
            $table->string('status', 20)->default('active'); // active, ended
            $table->timestamps();
        });

        Schema::create('rent_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lease_id')->constrained()->cascadeOnDelete();
            $table->date('period');                 // first day of the month covered
            $table->date('due_date');
            $table->unsignedBigInteger('amount_due');
            $table->unsignedBigInteger('amount_paid')->default(0);
            $table->date('paid_at')->nullable();
            $table->string('method', 20)->nullable(); // cash, mobile_money, bank_transfer, card
            $table->string('receipt_number', 30)->nullable()->unique();
            $table->timestamps();

            $table->unique(['lease_id', 'period']);
        });

        Schema::create('maintenance_tickets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('property_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->string('priority', 10)->default('normal'); // low, normal, urgent
            $table->string('status', 20)->default('open');     // open, in_progress, resolved
            $table->unsignedBigInteger('cost')->nullable();
            $table->timestamp('resolved_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('maintenance_tickets');
        Schema::dropIfExists('rent_payments');
        Schema::dropIfExists('leases');
        Schema::dropIfExists('tenants');
    }
};
