<?php

namespace App\Modules\Restaurant\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class RestaurantTable extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'restaurant_tables';

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'area',
        'table_number',
        'capacity',
        'status',
        'is_active',
    ];

    protected $casts = [
        'capacity' => 'integer',
        'is_active' => 'boolean',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(RestaurantOrder::class, 'table_id');
    }

    public function currentOrder(): HasOne
    {
        return $this->hasOne(RestaurantOrder::class, 'table_id')->whereIn('status', ['open', 'in_kitchen'])->latestOfMany();
    }
}

