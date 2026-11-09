<?php

namespace App\Modules\Pos\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Fiscal\Models\Invoice;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PosOrder extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'pos_orders';

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'shift_id',
        'customer_id',
        'user_id',
        'order_number',
        'payment_method',
        'subtotal',
        'discount_total',
        'tax_total',
        'total',
        'amount_received',
        'change_returned',
        'status',
        'invoice_id',
    ];

    protected $casts = [
        'subtotal' => 'decimal:4',
        'discount_total' => 'decimal:4',
        'tax_total' => 'decimal:4',
        'total' => 'decimal:4',
        'amount_received' => 'decimal:4',
        'change_returned' => 'decimal:4',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(PosCashShift::class, 'shift_id');
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class, 'invoice_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(PosOrderItem::class, 'pos_order_id');
    }
}

