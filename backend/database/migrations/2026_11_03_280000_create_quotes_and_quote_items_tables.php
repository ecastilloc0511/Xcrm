<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quotes', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('branch_id')->nullable()->constrained('branches')->nullOnDelete();
            $table->foreignUuid('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignUuid('opportunity_id')->nullable()->constrained('opportunities')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            
            $table->string('quote_number', 50);
            $table->string('title', 191);
            $table->string('status', 30)->default('draft'); // draft, sent, accepted, rejected, expired
            $table->string('currency', 3)->default('GTQ');
            $table->decimal('exchange_rate', 10, 4)->default(1.0000);
            
            // Precisiones monetarias decimal(15, 4)
            $table->decimal('subtotal', 15, 4)->default(0.0000);
            $table->decimal('discount_total', 15, 4)->default(0.0000);
            $table->decimal('tax_total', 15, 4)->default(0.0000);
            $table->decimal('total', 15, 4)->default(0.0000);
            
            $table->text('notes')->nullable();
            $table->text('terms_and_conditions')->nullable();
            
            $table->date('issued_date');
            $table->date('due_date')->nullable();
            
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('accepted_at')->nullable();
            $table->timestamp('rejected_at')->nullable();
            
            $table->timestamps();
            $table->softDeletes();
            
            // Índices compuestos para aislamiento multi-tenant y rendimiento
            $table->unique(['tenant_id', 'quote_number']);
            $table->index(['tenant_id', 'created_at']);
            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'customer_id']);
        });

        Schema::create('quote_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('quote_id')->constrained('quotes')->cascadeOnDelete();
            
            $table->string('description', 255);
            $table->decimal('quantity', 12, 4)->default(1.0000);
            $table->decimal('unit_price', 15, 4)->default(0.0000);
            $table->decimal('discount_percent', 5, 2)->default(0.00);
            $table->decimal('discount_amount', 15, 4)->default(0.0000);
            $table->decimal('tax_rate', 5, 2)->default(12.00); // 12% IVA estándar Guatemala
            $table->decimal('tax_amount', 15, 4)->default(0.0000);
            $table->decimal('line_total', 15, 4)->default(0.0000);
            
            $table->timestamps();
            
            $table->index(['tenant_id', 'quote_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quote_items');
        Schema::dropIfExists('quotes');
    }
};
