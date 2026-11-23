<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('integration_webhook_logs', function (Blueprint $table) {
            $table->string('event_key', 64)->nullable()->unique();
        });
    }

    public function down(): void
    {
        Schema::table('integration_webhook_logs', function (Blueprint $table) {
            $table->dropUnique(['event_key']);
            $table->dropColumn('event_key');
        });
    }
};
