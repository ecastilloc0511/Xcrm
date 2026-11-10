<?php

namespace App\Modules\HR\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Employee extends Model
{
    use HasFactory, SoftDeletes, BelongsToTenant;

    protected $table = 'employees';

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'user_id',
        'employee_code',
        'first_name',
        'last_name',
        'dpi',
        'nit',
        'email',
        'phone',
        'position',
        'department',
        'hire_date',
        'base_salary',
        'bonus_incentive',
        'status',
    ];

    protected $casts = [
        'hire_date' => 'date',
        'base_salary' => 'decimal:4',
        'bonus_incentive' => 'decimal:4',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function payrollItems(): HasMany
    {
        return $this->hasMany(PayrollItem::class, 'employee_id');
    }

    public function attendances(): HasMany
    {
        return $this->hasMany(Attendance::class, 'employee_id');
    }

    public function getFullNameAttribute(): string
    {
        return "{$this->first_name} {$this->last_name}";
    }
}

