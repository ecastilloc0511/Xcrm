<?php

namespace App\Modules\Workshop\Models;

use App\Core\Traits\BelongsToTenant;
use App\Modules\Inventory\Models\Product;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkshopOrderItem extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'workshop_order_items';

    protected $fillable = [
        'tenant_id',
        'order_id',
        'type',
        'product_id',
        'description',
        'quantity',
        'unit_price',
        'subtotal',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'unit_price' => 'decimal:4',
        'subtotal' => 'decimal:4',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(WorkshopOrder::class, 'order_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }
}

