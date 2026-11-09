<?php

namespace App\Modules\Workshop\Models;

use App\Core\Traits\BelongsToTenant;
use App\Modules\Crm\Models\Customer;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class WorkshopAsset extends Model
{
    use HasFactory, SoftDeletes, BelongsToTenant;

    protected $table = 'workshop_assets';

    protected $fillable = [
        'tenant_id',
        'customer_id',
        'asset_type',
        'brand',
        'model',
        'year',
        'identifier',
        'color',
        'notes',
    ];

    protected $casts = [
        'year' => 'integer',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(WorkshopOrder::class, 'asset_id');
    }
}

