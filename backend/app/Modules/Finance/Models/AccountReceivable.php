<?php

namespace App\Modules\Finance\Models;

use App\Core\Traits\BelongsToTenant;
use App\Modules\Crm\Models\Customer;
use App\Modules\Fiscal\Models\Invoice;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AccountReceivable extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'accounts_receivable';

    protected $fillable = [
        'tenant_id',
        'customer_id',
        'invoice_id',
        'document_number',
        'description',
        'currency',
        'total_amount',
        'paid_amount',
        'balance',
        'due_date',
        'status',
    ];

    protected $casts = [
        'total_amount' => 'decimal:4',
        'paid_amount' => 'decimal:4',
        'balance' => 'decimal:4',
        'due_date' => 'date',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class, 'invoice_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(CashFlowTransaction::class, 'receivable_id');
    }
}
