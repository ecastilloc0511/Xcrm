<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('whatsapp_accounts', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('phone_number_id', 50);
            $table->string('waba_id', 50)->nullable();
            $table->string('display_phone_number', 30);
            $table->text('access_token');
            $table->string('webhook_verify_token', 100)->nullable();
            $table->string('status', 30)->default('connected'); // connected, disconnected, pending
            $table->boolean('is_default')->default(true);
            $table->timestamps();

            $table->unique(['tenant_id', 'phone_number_id']);
            $table->index(['tenant_id', 'status']);
        });

        Schema::create('whatsapp_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('name', 100);
            $table->enum('category', ['marketing', 'utility', 'authentication'])->default('utility');
            $table->string('language', 10)->default('es');
            $table->text('body_text');
            $table->json('variables_sample')->nullable();
            $table->enum('status', ['APPROVED', 'PENDING', 'REJECTED'])->default('APPROVED');
            $table->string('meta_template_id', 100)->nullable();
            $table->timestamps();

            $table->unique(['tenant_id', 'name', 'language']);
            $table->index(['tenant_id', 'status']);
        });

        Schema::create('whatsapp_conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('customer_id')->nullable()->constrained('customers')->nullOnDelete();
            $table->string('contact_phone', 30);
            $table->string('contact_name', 150)->nullable();
            $table->timestamp('last_message_at')->nullable();
            $table->string('last_message_preview', 255)->nullable();
            $table->unsignedInteger('unread_count')->default(0);
            $table->enum('status', ['open', 'closed', 'archived'])->default('open');
            $table->timestamps();

            $table->unique(['tenant_id', 'contact_phone']);
            $table->index(['tenant_id', 'last_message_at']);
            $table->index(['tenant_id', 'status']);
        });

        Schema::create('whatsapp_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('conversation_id')->constrained('whatsapp_conversations')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('direction', ['inbound', 'outbound'])->default('outbound');
            $table->enum('message_type', ['text', 'template', 'document', 'image', 'interactive'])->default('text');
            $table->text('body');
            $table->string('meta_message_id', 100)->nullable();
            $table->enum('status', ['queued', 'sent', 'delivered', 'read', 'failed'])->default('sent');
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'conversation_id']);
            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('whatsapp_messages');
        Schema::dropIfExists('whatsapp_conversations');
        Schema::dropIfExists('whatsapp_templates');
        Schema::dropIfExists('whatsapp_accounts');
    }
};
