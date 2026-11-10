<?php

namespace App\Modules\Finance\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BankAccount extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'bank_accounts';

    protected $fillable = [
        'tenant_id',
        'name',
        'bank_name',
        'account_number',
        'account_type',
        'currency',
        'initial_balance',
        'current_balance',
        'status',
    ];

    protected $casts = [
        'initial_balance' => 'decimal:4',
        'current_balance' => 'decimal:4',
    ];

    public function cashFlowTransactions(): HasMany
    {
        return $this->hasMany(CashFlowTransaction::class, 'bank_account_id');
    }
}

