<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('integration_providers', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name');
            $table->enum('category', ['messaging', 'calendar', 'email', 'payments', 'automation', 'ecommerce']);
            $table->text('description');
            $table->string('icon')->nullable();
            $table->enum('auth_type', ['api_key', 'oauth2', 'webhook'])->default('api_key');
            $table->json('required_permissions')->nullable();
            $table->json('supported_capabilities');
            $table->enum('status', ['active', 'coming_soon', 'deprecated'])->default('active');
            $table->timestamps();

            $table->index(['category', 'status']);
        });

        Schema::create('tenant_integrations', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('provider_id')->constrained('integration_providers')->cascadeOnDelete();
            $table->string('name');
            $table->enum('status', ['connected', 'disconnected', 'error', 'pending'])->default('pending');
            $table->text('encrypted_credentials');
            $table->json('metadata')->nullable();
            $table->dateTime('last_sync_at')->nullable();
            $table->text('last_error')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'provider_id']);
        });

        Schema::create('integration_webhook_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->nullable()->constrained('tenants')->cascadeOnDelete();
            $table->string('provider_code');
            $table->string('event_type');
            $table->json('payload');
            $table->enum('status', ['received', 'processed', 'failed'])->default('received');
            $table->text('error_message')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'provider_code']);
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('integration_webhook_logs');
        Schema::dropIfExists('tenant_integrations');
        Schema::dropIfExists('integration_providers');
    }
};

