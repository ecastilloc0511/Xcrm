<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('modules', function (Blueprint $table) {
            $table->decimal('addon_price_monthly', 10, 2)->default(0.00)->after('status');
            $table->decimal('addon_price_annual', 10, 2)->default(0.00)->after('addon_price_monthly');
            $table->boolean('requires_approval')->default(true)->after('addon_price_annual');
        });

        Schema::table('tenant_modules', function (Blueprint $table) {
            $table->decimal('addon_price_applied', 10, 2)->default(0.00)->after('settings');
            $table->foreignUuid('approved_by')->nullable()->after('addon_price_applied');
            $table->timestamp('approved_at')->nullable()->after('approved_by');
            $table->timestamp('requested_at')->nullable()->after('approved_at');
            $table->text('notes')->nullable()->after('requested_at');
        });
    }

    public function down(): void
    {
        Schema::table('tenant_modules', function (Blueprint $table) {
            $table->dropColumn(['addon_price_applied', 'approved_by', 'approved_at', 'requested_at', 'notes']);
        });

        Schema::table('modules', function (Blueprint $table) {
            $table->dropColumn(['addon_price_monthly', 'addon_price_annual', 'requires_approval']);
        });
    }
};

