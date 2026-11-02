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
        Schema::create('tenants', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('slug')->unique();
            $table->string('commercial_name');
            $table->string('legal_name')->nullable();
            $table->string('tax_id')->nullable(); // NIT en Guatemala
            $table->string('custom_domain')->nullable()->unique();
            $table->string('status', 30)->default('active')->index();
            $table->string('currency', 3)->default('GTQ');
            $table->string('timezone', 50)->default('America/Guatemala');
            $table->json('settings')->nullable();
            $table->timestamp('trial_ends_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('tenants');
    }
};

