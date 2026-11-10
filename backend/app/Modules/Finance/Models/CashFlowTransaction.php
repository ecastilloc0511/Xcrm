<?php

namespace App\Modules\Finance\Models;

use App\Models\User;
use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CashFlowTransaction extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'cash_flow_transactions';

    protected $fillable = [
        'tenant_id',
        'bank_account_id',
        'type',
        'amount',
        'currency',
        'payment_method',
        'reference_number',
        'category',
        'receivable_id',
        'payable_id',
        'description',
        'transaction_date',
        'created_by',
    ];

    protected $casts = [
        'amount' => 'decimal:4',
        'transaction_date' => 'datetime',
    ];

    public function bankAccount(): BelongsTo
    {
        return $this->belongsTo(BankAccount::class, 'bank_account_id');
    }

    public function receivable(): BelongsTo
    {
        return $this->belongsTo(AccountReceivable::class, 'receivable_id');
    }

    public function payable(): BelongsTo
    {
        return $this->belongsTo(AccountPayable::class, 'payable_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
