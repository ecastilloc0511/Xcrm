<?php

namespace App\Modules\Restaurant\Models;

use App\Core\Traits\BelongsToTenant;
use App\Modules\Inventory\Models\Product;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RestaurantOrderItem extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'restaurant_order_items';

    protected $fillable = [
        'tenant_id',
        'order_id',
        'product_id',
        'name',
        'quantity',
        'unit_price',
        'subtotal',
        'kitchen_notes',
        'kitchen_status',
    ];

    protected $casts = [
        'quantity' => 'decimal:2',
        'unit_price' => 'decimal:4',
        'subtotal' => 'decimal:4',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(RestaurantOrder::class, 'order_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }
}

