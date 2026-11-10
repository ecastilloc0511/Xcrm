<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignUuid('branch_id')->constrained('branches')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('employee_code');
            $table->string('first_name');
            $table->string('last_name');
            $table->string('dpi', 20);
            $table->string('nit', 20)->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 25)->nullable();
            $table->string('position');
            $table->string('department');
            $table->date('hire_date');
            $table->decimal('base_salary', 15, 4);
            $table->decimal('bonus_incentive', 15, 4)->default(250.00);
            $table->enum('status', ['active', 'inactive', 'suspended'])->default('active');
            $table->timestamps();
            $table->softDeletes();

            $table->index(['tenant_id', 'branch_id']);
            $table->index(['tenant_id', 'status']);
            $table->unique(['tenant_id', 'employee_code']);
            $table->unique(['tenant_id', 'dpi']);
        });

        Schema::create('payrolls', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->string('payroll_code');
            $table->enum('period_type', ['biweekly', 'monthly'])->default('monthly');
            $table->date('period_start');
            $table->date('period_end');
            $table->decimal('total_gross', 15, 4)->default(0);
            $table->decimal('total_deductions', 15, 4)->default(0);
            $table->decimal('total_net', 15, 4)->default(0);
            $table->enum('status', ['draft', 'approved', 'paid'])->default('draft');
            $table->dateTime('paid_at')->nullable();
            $table->foreignId('bank_account_id')->nullable()->constrained('bank_accounts')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['tenant_id', 'status']);
            $table->index(['tenant_id', 'period_start']);
            $table->unique(['tenant_id', 'payroll_code']);
        });

        Schema::create('payroll_items', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('payroll_id')->constrained('payrolls')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->decimal('base_salary', 15, 4);
            $table->decimal('bonus_incentive', 15, 4)->default(250.00);
            $table->decimal('commissions', 15, 4)->default(0);
            $table->decimal('overtime_pay', 15, 4)->default(0);
            $table->decimal('gross_total', 15, 4);
            $table->decimal('igss_deduction', 15, 4)->default(0);
            $table->decimal('isr_deduction', 15, 4)->default(0);
            $table->decimal('other_deductions', 15, 4)->default(0);
            $table->decimal('total_deductions', 15, 4);
            $table->decimal('net_pay', 15, 4);
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'payroll_id']);
            $table->index(['tenant_id', 'employee_id']);
        });

        Schema::create('attendances', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('tenant_id')->constrained('tenants')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->date('date');
            $table->time('check_in')->nullable();
            $table->time('check_out')->nullable();
            $table->enum('status', ['present', 'late', 'absent', 'permission'])->default('present');
            $table->string('notes')->nullable();
            $table->timestamps();

            $table->index(['tenant_id', 'employee_id', 'date']);
            $table->unique(['tenant_id', 'employee_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('payroll_items');
        Schema::dropIfExists('payrolls');
        Schema::dropIfExists('employees');
    }
};

