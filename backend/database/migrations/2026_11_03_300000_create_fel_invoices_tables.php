<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invoices', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('branch_id')->nullable()->constrained('branches')->nullOnDelete();
            $table->foreignUuid('customer_id')->constrained('customers')->cascadeOnDelete();
            $table->foreignUuid('quote_id')->nullable()->constrained('quotes')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            
            // Datos del DTE SAT
            $table->string('dte_type', 10)->default('FACT'); // FACT, FCAM, FPEQ, NCRE, FESP
            $table->string('status', 30)->default('draft'); // draft, certified, annulled
            $table->string('dte_uuid', 36)->nullable(); // Número de Autorización SAT
            $table->string('dte_series', 50)->nullable();
            $table->string('dte_number', 50)->nullable();
            $table->string('internal_code', 50); // Número de control interno (ej. FAC-2026-0001)
            
            // Receptor fiscal
            $table->string('receiver_tax_id', 30)->default('CF'); // NIT o CF
            $table->string('receiver_name', 200);
            $table->string('receiver_address', 255)->nullable();
            $table->string('receiver_email', 150)->nullable();
            
            // Moneda y precisiones monetarias decimal(15, 4)
            $table->string('currency', 3)->default('GTQ');
            $table->decimal('exchange_rate', 10, 4)->default(1.0000);
            $table->decimal('subtotal', 15, 4)->default(0.0000);
            $table->decimal('discount_total', 15, 4)->default(0.0000);
            $table->decimal('tax_total', 15, 4)->default(0.0000); // 12% IVA Guatemala
            $table->decimal('total', 15, 4)->default(0.0000);
            
            $table->timestamp('issued_at')->useCurrent();
            $table->timestamp('certified_at')->nullable();
            $table->timestamp('annulled_at')->nullable();
            $table->text('annulment_reason')->nullable();
            
            $table->longText('xml_signed')->nullable();
            $table->text('certifier_response')->nullable();
            
            $table->timestamps();
            $table->softDeletes();
            
            // Índices compuestos para aislamiento multi-tenant y consultas fiscales
            $table->unique(['tenant_id', 'internal_code']);
            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'dte_uuid']);
            $table->index(['tenant_id', 'created_at']);
        });

        Schema::create('invoice_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('invoice_id')->constrained('invoices')->cascadeOnDelete();
            
            $table->string('item_type', 20)->default('bien'); // bien, servicio
            $table->string('description', 255);
            $table->decimal('quantity', 12, 4)->default(1.0000);
            $table->decimal('unit_price', 15, 4)->default(0.0000);
            $table->decimal('discount_amount', 15, 4)->default(0.0000);
            $table->decimal('tax_rate', 5, 2)->default(12.00); // 12% IVA SAT
            $table->decimal('tax_amount', 15, 4)->default(0.0000);
            $table->decimal('line_total', 15, 4)->default(0.0000);
            
            $table->timestamps();
            
            $table->index(['tenant_id', 'invoice_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invoice_items');
        Schema::dropIfExists('invoices');
    }
};
