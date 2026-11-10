<?php

namespace App\Modules\HR\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PayrollItem extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'payroll_items';

    protected $fillable = [
        'tenant_id',
        'payroll_id',
        'employee_id',
        'base_salary',
        'bonus_incentive',
        'commissions',
        'overtime_pay',
        'gross_total',
        'igss_deduction',
        'isr_deduction',
        'other_deductions',
        'total_deductions',
        'net_pay',
        'notes',
    ];

    protected $casts = [
        'base_salary' => 'decimal:4',
        'bonus_incentive' => 'decimal:4',
        'commissions' => 'decimal:4',
        'overtime_pay' => 'decimal:4',
        'gross_total' => 'decimal:4',
        'igss_deduction' => 'decimal:4',
        'isr_deduction' => 'decimal:4',
        'other_deductions' => 'decimal:4',
        'total_deductions' => 'decimal:4',
        'net_pay' => 'decimal:4',
    ];

    public function payroll(): BelongsTo
    {
        return $this->belongsTo(Payroll::class, 'payroll_id');
    }

    public function employee(): BelongsTo
    {
        return $this->belongsTo(Employee::class, 'employee_id');
    }
}

