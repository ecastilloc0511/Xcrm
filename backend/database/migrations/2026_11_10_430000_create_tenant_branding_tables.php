<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tenant_branding', function (Blueprint $table) {
            $table->id();
            $table->uuid('tenant_id')->unique();
            $table->string('logo_url')->nullable();
            $table->string('logo_dark_url')->nullable();
            $table->string('favicon_url')->nullable();
            $table->string('primary_color', 20)->default('#2B7BFF');
            $table->string('secondary_color', 20)->default('#0A1024');
            $table->string('accent_color', 20)->default('#10B981');
            $table->string('sidebar_color', 20)->default('#0A1024');
            $table->string('theme_mode', 20)->default('light'); // light, dark, system
            $table->string('font_family', 50)->default('Inter, sans-serif');
            $table->text('invoice_footer_text')->nullable();
            $table->text('quote_disclaimer')->nullable();
            $table->text('custom_css')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
        });

        Schema::create('tenant_branding_assets', function (Blueprint $table) {
            $table->id();
            $table->uuid('tenant_id')->index();
            $table->string('asset_type', 50); // logo, logo_dark, favicon, invoice_stamp, watermark
            $table->string('file_path');
            $table->string('file_name');
            $table->string('mime_type', 100);
            $table->unsignedInteger('file_size');
            $table->unsignedBigInteger('uploaded_by')->nullable();
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->onDelete('cascade');
            $table->foreign('uploaded_by')->references('id')->on('users')->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tenant_branding_assets');
        Schema::dropIfExists('tenant_branding');
    }
};

