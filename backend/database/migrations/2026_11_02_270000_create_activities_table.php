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
        Schema::create('activities', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('type', 30)->default('task'); // task, call, meeting, note, reminder
            $table->string('subject', 255);
            $table->text('description')->nullable();
            
            $table->dateTime('due_date')->nullable();
            $table->string('status', 20)->default('pending'); // pending, completed, cancelled
            $table->string('priority', 20)->default('medium'); // low, medium, high, urgent
            
            $table->foreignId('assigned_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignUuid('customer_id')->nullable()->constrained('customers')->cascadeOnDelete();
            $table->foreignUuid('lead_id')->nullable()->constrained('leads')->cascadeOnDelete();
            $table->foreignUuid('opportunity_id')->nullable()->constrained('opportunities')->cascadeOnDelete();
            
            $table->timestamp('completed_at')->nullable();
            $table->text('result')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'due_date']);
            $table->index(['tenant_id', 'customer_id']);
            $table->index(['tenant_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('activities');
    }
};

