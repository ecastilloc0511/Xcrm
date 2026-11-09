<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workshop_assets', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->string('asset_type', 50)->default('vehicle'); // vehicle, machinery, electronic, appliance
            $table->string('brand', 100);
            $table->string('model', 100);
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('identifier', 100); // Placa, VIN, Número de Serie, IMEI
            $table->string('color', 50)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['tenant_id', 'customer_id']);
            $table->index(['tenant_id', 'identifier']);
        });

        Schema::create('workshop_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignUuid('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignId('asset_id')->constrained('workshop_assets')->cascadeOnDelete();
            $table->foreignId('technician_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('order_number', 50);
            $table->enum('status', [
                'reception',
                'diagnosing',
                'waiting_approval',
                'in_progress',
                'ready',
                'delivered',
                'cancelled'
            ])->default('reception');
            $table->decimal('entry_mileage', 10, 2)->nullable();
            $table->string('fuel_level', 20)->nullable();
            $table->text('customer_complaint');
            $table->text('diagnostic')->nullable();
            $table->text('internal_notes')->nullable();
            $table->decimal('labor_total', 15, 4)->default(0.0000);
            $table->decimal('parts_total', 15, 4)->default(0.0000);
            $table->decimal('subtotal', 15, 4)->default(0.0000);
            $table->decimal('tax_amount', 15, 4)->default(0.0000);
            $table->decimal('total_amount', 15, 4)->default(0.0000);
            $table->dateTime('received_at');
            $table->dateTime('promised_at')->nullable();
            $table->dateTime('completed_at')->nullable();
            $table->dateTime('delivered_at')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'branch_id']);
            $table->index(['tenant_id', 'customer_id']);
            $table->index(['tenant_id', 'order_number']);
            $table->index(['tenant_id', 'created_at']);
        });

        Schema::create('workshop_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('order_id')->constrained('workshop_orders')->cascadeOnDelete();
            $table->enum('type', ['labor', 'part'])->default('labor');
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('description', 255);
            $table->decimal('quantity', 10, 2)->default(1.00);
            $table->decimal('unit_price', 15, 4);
            $table->decimal('subtotal', 15, 4);
            $table->timestamps();

            $table->index(['tenant_id', 'order_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workshop_order_items');
        Schema::dropIfExists('workshop_orders');
        Schema::dropIfExists('workshop_assets');
    }
};

