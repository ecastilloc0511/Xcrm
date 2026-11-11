<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('web_widgets', function (Blueprint $table) {
            $table->id();
            $table->uuid('tenant_id')->index();
            $table->string('widget_key', 64)->unique();
            $table->string('name', 120);
            $table->string('title', 120)->default('¿Necesitas ayuda?');
            $table->string('subtitle', 150)->default('Estamos en línea para atenderte');
            $table->text('welcome_message')->nullable();
            $table->string('avatar_url')->nullable();
            $table->string('primary_color', 20)->default('#2B7BFF');
            $table->string('position', 20)->default('bottom-right'); // bottom-right, bottom-left
            $table->string('theme_mode', 20)->default('light'); // light, dark, system
            $table->json('allowed_domains')->nullable();
            $table->boolean('require_contact_info')->default(true);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('total_conversations')->default(0);
            $table->unsignedInteger('total_messages')->default(0);
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
        });

        Schema::create('web_widget_sessions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('widget_id')->index();
            $table->uuid('tenant_id')->index();
            $table->string('session_token', 64)->unique();
            $table->string('visitor_ip', 45)->nullable();
            $table->string('visitor_origin', 255)->nullable();
            $table->string('visitor_name', 120)->nullable();
            $table->string('visitor_email', 150)->nullable();
            $table->string('visitor_phone', 50)->nullable();
            $table->uuid('customer_id')->nullable();
            $table->uuid('lead_id')->nullable();
            $table->string('status', 20)->default('active'); // active, closed, transferred
            $table->timestamp('last_activity_at')->nullable();
            $table->timestamps();

            $table->foreign('widget_id')->references('id')->on('web_widgets')->onDelete('cascade');
            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
            $table->foreign('customer_id')->references('id')->on('customers')->onDelete('set null');
            $table->foreign('lead_id')->references('id')->on('leads')->onDelete('set null');
        });

        Schema::create('web_widget_messages', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('session_id')->index();
            $table->string('sender_type', 20)->default('visitor'); // visitor, agent, bot, system
            $table->string('sender_name', 100)->nullable();
            $table->text('message');
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->foreign('session_id')->references('id')->on('web_widget_sessions')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('web_widget_messages');
        Schema::dropIfExists('web_widget_sessions');
        Schema::dropIfExists('web_widgets');
    }
};
