<?php

namespace App\Modules\Fiscal\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Models\Quote;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Invoice extends Model
{
    use HasFactory, HasUuids, SoftDeletes, BelongsToTenant;

    protected $table = 'invoices';

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'customer_id',
        'quote_id',
        'user_id',
        'dte_type',
        'status',
        'dte_uuid',
        'dte_series',
        'dte_number',
        'internal_code',
        'receiver_tax_id',
        'receiver_name',
        'receiver_address',
        'receiver_email',
        'currency',
        'exchange_rate',
        'subtotal',
        'discount_total',
        'tax_total',
        'total',
        'issued_at',
        'certified_at',
        'annulled_at',
        'annulment_reason',
        'xml_signed',
        'certifier_response',
    ];

    protected $casts = [
        'exchange_rate' => 'decimal:4',
        'subtotal' => 'decimal:4',
        'discount_total' => 'decimal:4',
        'tax_total' => 'decimal:4',
        'total' => 'decimal:4',
        'issued_at' => 'datetime',
        'certified_at' => 'datetime',
        'annulled_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function quote(): BelongsTo
    {
        return $this->belongsTo(Quote::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function emitterUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function felDocument(): HasOne
    {
        return $this->hasOne(\App\Modules\Fiscal\Models\FelDocument::class, 'invoice_id');
    }

    public function isCertified(): bool
    {
        return $this->status === 'certified';
    }

    public function isAnnulled(): bool
    {
        return $this->status === 'annulled';
    }

    public function recalculateTotals(): void
    {
        $subtotal = 0.0;
        $discount = 0.0;
        $tax = 0.0;
        $total = 0.0;

        foreach ($this->items as $item) {
            $rawLine = (float)$item->quantity * (float)$item->unit_price;
            $subtotal += $rawLine;
            $discount += (float)$item->discount_amount;
            $tax += (float)$item->tax_amount;
            $total += (float)$item->line_total;
        }

        $this->update([
            'subtotal' => $subtotal,
            'discount_total' => $discount,
            'tax_total' => $tax,
            'total' => $total,
        ]);
    }
}
