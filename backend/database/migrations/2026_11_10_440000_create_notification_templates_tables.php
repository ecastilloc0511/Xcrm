<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_templates', function (Blueprint $table) {
            $table->id();
            $table->uuid('tenant_id')->nullable()->index(); // null = plantilla base del sistema
            $table->string('code', 60)->index();
            $table->string('name', 120);
            $table->string('channel', 30)->default('email'); // email, whatsapp, sms, internal
            $table->string('category', 50)->default('crm'); // crm, fiscal, appointments, auth, support
            $table->string('subject', 255)->nullable();
            $table->text('body_html');
            $table->text('body_text')->nullable();
            $table->json('available_variables')->nullable();
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
            $table->unique(['tenant_id', 'code', 'channel']);
        });

        Schema::create('notification_dispatches', function (Blueprint $table) {
            $table->id();
            $table->uuid('tenant_id')->index();
            $table->string('template_code', 60)->index();
            $table->string('channel', 30)->default('email');
            $table->string('recipient', 255);
            $table->string('subject', 255)->nullable();
            $table->text('content');
            $table->string('status', 20)->default('pending'); // pending, sent, failed
            $table->text('error_message')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_dispatches');
        Schema::dropIfExists('notification_templates');
    }
};

