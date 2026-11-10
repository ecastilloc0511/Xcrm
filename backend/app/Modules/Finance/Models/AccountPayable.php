<?php

namespace App\Modules\Finance\Models;

use App\Core\Traits\BelongsToTenant;
use App\Modules\Purchases\Models\PurchaseOrder;
use App\Modules\Purchases\Models\Supplier;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AccountPayable extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'accounts_payable';

    protected $fillable = [
        'tenant_id',
        'supplier_id',
        'purchase_order_id',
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

    public function supplier(): BelongsTo
    {
        return $this->belongsTo(Supplier::class, 'supplier_id');
    }

    public function purchaseOrder(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class, 'purchase_order_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(CashFlowTransaction::class, 'payable_id');
    }
}

