<?php

namespace App\Modules\Workshop\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WorkshopOrder extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'workshop_orders';

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'customer_id',
        'asset_id',
        'technician_id',
        'order_number',
        'status',
        'entry_mileage',
        'fuel_level',
        'customer_complaint',
        'diagnostic',
        'internal_notes',
        'labor_total',
        'parts_total',
        'subtotal',
        'tax_amount',
        'total_amount',
        'received_at',
        'promised_at',
        'completed_at',
        'delivered_at',
    ];

    protected $casts = [
        'entry_mileage' => 'decimal:2',
        'labor_total' => 'decimal:4',
        'parts_total' => 'decimal:4',
        'subtotal' => 'decimal:4',
        'tax_amount' => 'decimal:4',
        'total_amount' => 'decimal:4',
        'received_at' => 'datetime',
        'promised_at' => 'datetime',
        'completed_at' => 'datetime',
        'delivered_at' => 'datetime',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(WorkshopAsset::class, 'asset_id');
    }

    public function technician(): BelongsTo
    {
        return $this->belongsTo(User::class, 'technician_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(WorkshopOrderItem::class, 'order_id');
    }
}

