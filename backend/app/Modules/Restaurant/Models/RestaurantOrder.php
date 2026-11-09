<?php

namespace App\Modules\Restaurant\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class RestaurantOrder extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'restaurant_orders';

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'table_id',
        'customer_id',
        'waiter_id',
        'order_number',
        'diners_count',
        'status',
        'notes',
        'subtotal',
        'tax_amount',
        'tip_amount',
        'total_amount',
        'opened_at',
        'closed_at',
    ];

    protected $casts = [
        'diners_count' => 'integer',
        'subtotal' => 'decimal:4',
        'tax_amount' => 'decimal:4',
        'tip_amount' => 'decimal:4',
        'total_amount' => 'decimal:4',
        'opened_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function table(): BelongsTo
    {
        return $this->belongsTo(RestaurantTable::class, 'table_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function waiter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'waiter_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(RestaurantOrderItem::class, 'order_id');
    }
}

