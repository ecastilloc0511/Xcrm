<?php

namespace App\Modules\Crm\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuoteItem extends Model
{
    use HasFactory, HasUuids, BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'quote_id',
        'description',
        'quantity',
        'unit_price',
        'discount_percent',
        'discount_amount',
        'tax_rate',
        'tax_amount',
        'line_total',
    ];

    protected $casts = [
        'quantity' => 'decimal:4',
        'unit_price' => 'decimal:4',
        'discount_percent' => 'decimal:2',
        'discount_amount' => 'decimal:4',
        'tax_rate' => 'decimal:2',
        'tax_amount' => 'decimal:4',
        'line_total' => 'decimal:4',
    ];

    public function quote(): BelongsTo
    {
        return $this->belongsTo(Quote::class);
    }

    /**
     * Calcula automáticamente los importes de la línea.
     */
    public function calculateAmounts(): void
    {
        $rawSubtotal = (float)$this->quantity * (float)$this->unit_price;
        $discountRate = ((float)$this->discount_percent) / 100.0;
        $this->discount_amount = $rawSubtotal * $discountRate;
        
        $baseImponible = $rawSubtotal - $this->discount_amount;
        $taxRate = ((float)$this->tax_rate) / 100.0;
        $this->tax_amount = $baseImponible * $taxRate;
        
        $this->line_total = $baseImponible + $this->tax_amount;
    }
}
