<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_agents', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('name', 120);
            $table->text('description')->nullable();
            $table->string('provider', 50)->default('openai'); // openai, gemini, anthropic, custom
            $table->string('model', 60)->default('gpt-4o-mini');
            $table->string('language', 20)->default('es');
            $table->string('communication_style', 50)->default('comercial'); // formal, amigable, conciso, comercial
            $table->decimal('temperature', 3, 2)->default(0.70);
            $table->unsignedInteger('max_tokens')->default(1000);
            $table->text('welcome_message')->nullable();
            $table->text('error_message')->nullable();
            $table->json('operating_hours')->nullable();
            $table->json('allowed_tools')->nullable(); // searchProducts, checkInventory, createLead, createQuote, etc.
            $table->json('channels')->nullable(); // web_widget, whatsapp, omnichannel, internal
            $table->boolean('is_active')->default(true);
            $table->boolean('is_default')->default(false);
            $table->timestamps();

            $table->index(['tenant_id', 'is_active']);
        });

        Schema::create('ai_agent_prompt_versions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('agent_id')->constrained('ai_agents')->cascadeOnDelete();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->unsignedInteger('version')->default(1);
            $table->text('system_prompt');
            $table->string('change_summary', 255)->nullable();
            $table->boolean('is_published')->default(true);
            $table->unsignedBigInteger('published_by')->nullable();
            $table->timestamps();

            $table->unique(['agent_id', 'version']);
            $table->index(['tenant_id', 'agent_id']);
        });

        Schema::create('ai_agent_knowledge_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('agent_id')->constrained('ai_agents')->cascadeOnDelete();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('title', 150);
            $table->string('type', 50)->default('faq'); // faq, document, policy, product_info
            $table->text('content');
            $table->json('tags')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['tenant_id', 'agent_id', 'is_active']);
        });

        Schema::create('ai_agent_usage_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->unsignedBigInteger('agent_id')->nullable();
            $table->string('channel', 50)->default('playground');
            $table->string('provider', 50)->default('openai');
            $table->string('model', 60)->default('gpt-4o-mini');
            $table->unsignedInteger('prompt_tokens')->default(0);
            $table->unsignedInteger('completion_tokens')->default(0);
            $table->unsignedInteger('total_tokens')->default(0);
            $table->json('tools_invoked')->nullable();
            $table->unsignedInteger('response_time_ms')->default(0);
            $table->decimal('cost_estimated', 8, 6)->default(0.000000);
            $table->string('status', 30)->default('success'); // success, failed, quota_exceeded
            $table->timestamp('created_at')->useCurrent();

            $table->index(['tenant_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_agent_usage_logs');
        Schema::dropIfExists('ai_agent_knowledge_items');
        Schema::dropIfExists('ai_agent_prompt_versions');
        Schema::dropIfExists('ai_agents');
    }
};

