<?php

namespace App\Modules\Crm\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;

class Quote extends Model
{
    use HasFactory, HasUuids, SoftDeletes, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'customer_id',
        'opportunity_id',
        'user_id',
        'quote_number',
        'title',
        'status',
        'currency',
        'exchange_rate',
        'subtotal',
        'discount_total',
        'tax_total',
        'total',
        'notes',
        'terms_and_conditions',
        'issued_date',
        'due_date',
        'sent_at',
        'accepted_at',
        'rejected_at',
    ];

    protected $casts = [
        'exchange_rate' => 'decimal:4',
        'subtotal' => 'decimal:4',
        'discount_total' => 'decimal:4',
        'tax_total' => 'decimal:4',
        'total' => 'decimal:4',
        'issued_date' => 'date',
        'due_date' => 'date',
        'sent_at' => 'datetime',
        'accepted_at' => 'datetime',
        'rejected_at' => 'datetime',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function opportunity(): BelongsTo
    {
        return $this->belongsTo(Opportunity::class);
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(QuoteItem::class);
    }

    /**
     * Recalcula los totales de la cotización de forma atómica a partir de sus líneas.
     */
    public function recalculateTotals(): void
    {
        $subtotal = 0.0;
        $discountTotal = 0.0;
        $taxTotal = 0.0;
        $total = 0.0;

        foreach ($this->items as $item) {
            $rawLineSubtotal = (float)$item->quantity * (float)$item->unit_price;
            $subtotal += $rawLineSubtotal;
            $discountTotal += (float)$item->discount_amount;
            $taxTotal += (float)$item->tax_amount;
            $total += (float)$item->line_total;
        }

        $this->update([
            'subtotal' => $subtotal,
            'discount_total' => $discountTotal,
            'tax_total' => $taxTotal,
            'total' => $total,
        ]);
    }

    public function markAsSent(): void
    {
        $this->update([
            'status' => 'sent',
            'sent_at' => now(),
        ]);
    }

    public function markAsAccepted(): void
    {
        DB::transaction(function () {
            $this->update([
                'status' => 'accepted',
                'accepted_at' => now(),
            ]);

            // Si está vinculada a una oportunidad y ésta sigue abierta, marcarla como ganada
            if ($this->opportunity && $this->opportunity->status === 'open') {
                $this->opportunity->markAsWon();
            }
        });
    }

    public function markAsRejected(): void
    {
        $this->update([
            'status' => 'rejected',
            'rejected_at' => now(),
        ]);
    }
}
