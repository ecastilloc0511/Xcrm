<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_fel_configs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            
            $table->string('environment', 20)->default('sandbox'); // sandbox, production
            $table->string('infile_signing_url', 255)->default('https://feel.com.gt');
            $table->string('infile_certifying_url', 255)->default('https://feel.com.gt');
            $table->string('infile_prefijo_ws', 100)->nullable();
            $table->text('infile_llave_firma')->nullable(); // Cifrado con cast encrypted
            $table->text('infile_llave_api')->nullable();   // Cifrado con cast encrypted
            
            // Datos fiscales del emisor ante la SAT
            $table->string('nit_emisor', 30);
            $table->string('nombre_emisor', 200);
            $table->string('nombre_comercial', 200);
            $table->string('afiliacion_iva', 10)->default('GEN'); // GEN (General 12%), PEQ (Pequeño Contribuyente)
            $table->string('codigo_establecimiento', 20)->default('1');
            $table->string('correo_emisor', 150)->nullable();
            
            // Dirección fiscal
            $table->string('direccion', 255)->default('Ciudad de Guatemala');
            $table->string('codigo_postal', 20)->default('01001');
            $table->string('municipio', 100)->default('GUATEMALA');
            $table->string('departamento', 100)->default('GUATEMALA');
            $table->string('pais', 5)->default('GT');
            
            // Configuración de Frases SAT (JSON)
            $table->json('frases_config')->nullable();
            $table->boolean('is_active')->default(true);
            
            $table->timestamps();
            
            $table->unique('tenant_id');
            $table->index(['tenant_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('company_fel_configs');
    }
};
