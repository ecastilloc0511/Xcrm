<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Tabla de Planes Comerciales
        Schema::create('plans', function (Blueprint $table) {
            $table->string('id', 50)->primary(); // starter, pro, enterprise
            $table->string('name', 100);
            $table->text('description')->nullable();
            
            // Precisiones monetarias decimal(15, 4)
            $table->decimal('price_monthly', 15, 4)->default(0.0000);
            $table->decimal('price_annual', 15, 4)->default(0.0000);
            $table->string('currency', 3)->default('GTQ');
            
            // Cuotas del plan (-1 = ilimitado)
            $table->integer('max_users')->default(3);
            $table->integer('max_branches')->default(1);
            $table->integer('max_customers')->default(250);
            $table->integer('max_storage_mb')->default(1024);
            
            // Módulos incluidos por defecto
            $table->json('included_modules')->nullable();
            
            $table->boolean('is_active')->default(true);
            $table->boolean('is_popular')->default(false);
            $table->integer('sort_order')->default(0);
            
            $table->timestamps();
        });

        // 2. Tabla de Suscripciones por Tenant
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('plan_id', 50);
            $table->foreign('plan_id')->references('id')->on('plans')->restrictOnDelete();
            
            $table->string('billing_cycle', 20)->default('monthly'); // monthly, annual
            $table->string('status', 30)->default('trialing'); // trialing, active, past_due, cancelled, expired
            
            $table->decimal('amount', 15, 4)->default(0.0000);
            $table->string('currency', 3)->default('GTQ');
            
            $table->timestamp('starts_at');
            $table->timestamp('renews_at')->nullable();
            $table->timestamp('ends_at')->nullable();
            $table->timestamp('trial_ends_at')->nullable();
            
            $table->json('custom_quotas')->nullable(); // Sobre-escrituras personalizadas
            
            $table->timestamps();
            
            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'created_at']);
        });

        // 3. Bitácora de Eventos de Suscripción (Auditoría SaaS)
        Schema::create('subscription_events', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('subscription_id')->nullable()->constrained('subscriptions')->nullOnDelete();
            
            $table->string('event_type', 50); // created, upgraded, downgraded, renewed, cancelled, quota_exceeded
            $table->json('payload')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            
            $table->timestamp('created_at')->useCurrent();
            
            $table->index(['tenant_id', 'created_at']);
            $table->index(['tenant_id', 'event_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('subscription_events');
        Schema::dropIfExists('subscriptions');
        Schema::dropIfExists('plans');
    }
};

