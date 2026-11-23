<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('fel_documents', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('invoice_id')->nullable()->constrained('invoices')->nullOnDelete();
            $table->foreignUuid('user_id')->nullable()->constrained('users')->nullOnDelete();

            $table->string('tipo_dte', 10)->default('FACT'); // FACT, FPEQ, FCAM, NCRE, NDEB
            $table->string('estado', 20)->default('draft'); // draft, pending, certified, cancelled, contingency, error
            $table->string('internal_code', 50)->nullable();

            $table->string('uuid_autorizacion', 100)->nullable();
            $table->string('serie', 50)->nullable();
            $table->string('numero_dte', 50)->nullable();

            $table->dateTime('fecha_emision')->nullable();
            $table->dateTime('fecha_certificacion')->nullable();
            $table->dateTime('fecha_anulacion')->nullable();
            $table->text('motivo_anulacion')->nullable();

            $table->string('numero_acceso_contingencia', 20)->nullable(); // 9 dígitos numéricos

            // Receptor
            $table->string('receiver_tax_id', 30)->default('CF');
            $table->string('receiver_name', 200)->default('Consumidor Final');
            $table->string('receiver_email', 150)->nullable();
            $table->string('receiver_address', 255)->nullable();

            // Totales
            $table->string('currency', 5)->default('GTQ');
            $table->decimal('subtotal', 14, 4)->default(0);
            $table->decimal('discount_total', 14, 4)->default(0);
            $table->decimal('tax_total', 14, 4)->default(0);
            $table->decimal('total', 14, 4)->default(0);

            // Datos estructurados en JSON
            $table->json('items_data')->nullable();
            $table->json('complemento_data')->nullable(); // Para FCAM (abonos) o NCRE/NDEB (referencias)

            // XMLs
            $table->longText('xml_unsigned')->nullable();
            $table->longText('xml_signed')->nullable();
            $table->longText('xml_certified')->nullable();
            $table->string('xml_path', 255)->nullable();

            // Trazabilidad y diagnósticos
            $table->json('error_log')->nullable();
            $table->json('raw_certifier_response')->nullable();

            $table->timestamps();

            $table->index(['tenant_id', 'estado']);
            $table->index(['tenant_id', 'tipo_dte']);
            $table->index('uuid_autorizacion');
            $table->index('numero_acceso_contingencia');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('fel_documents');
    }
};
