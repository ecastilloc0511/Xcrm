<?php

namespace App\Modules\Inventory\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InventoryStock extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'inventory_stocks';

    protected $fillable = [
        'tenant_id',
        'product_id',
        'branch_id',
        'current_stock',
        'reserved_stock',
    ];

    protected $casts = [
        'current_stock' => 'decimal:4',
        'reserved_stock' => 'decimal:4',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'product_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }
}
