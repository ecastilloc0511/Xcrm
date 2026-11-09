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
        Schema::create('ai_tenant_quotas', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->unsignedInteger('monthly_token_limit')->default(250000);
            $table->unsignedInteger('tokens_used_this_month')->default(0);
            $table->date('reset_date');
            $table->timestamps();

            $table->unique('tenant_id');
        });

        Schema::create('ai_conversations', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('title', 255);
            $table->enum('context_type', ['general', 'customer', 'lead', 'opportunity', 'quote'])->default('general');
            $table->string('context_id', 50)->nullable();
            $table->unsignedInteger('total_tokens')->default(0);
            $table->timestamps();

            $table->index(['tenant_id', 'user_id']);
            $table->index(['tenant_id', 'context_type']);
            $table->index(['tenant_id', 'created_at']);
        });

        Schema::create('ai_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('conversation_id')->constrained('ai_conversations')->cascadeOnDelete();
            $table->enum('role', ['system', 'user', 'assistant', 'tool'])->default('user');
            $table->text('content');
            $table->unsignedInteger('tokens')->default(0);
            $table->json('tool_calls')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'conversation_id']);
            $table->index(['tenant_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_messages');
        Schema::dropIfExists('ai_conversations');
        Schema::dropIfExists('ai_tenant_quotas');
    }
};

