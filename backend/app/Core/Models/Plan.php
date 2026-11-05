<?php

namespace App\Core\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Plan extends Model
{
    use HasFactory;

    protected $table = 'plans';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'name',
        'description',
        'price_monthly',
        'price_annual',
        'currency',
        'max_users',
        'max_branches',
        'max_customers',
        'max_storage_mb',
        'included_modules',
        'is_active',
        'is_popular',
        'sort_order',
    ];

    protected $casts = [
        'price_monthly' => 'decimal:4',
        'price_annual' => 'decimal:4',
        'max_users' => 'integer',
        'max_branches' => 'integer',
        'max_customers' => 'integer',
        'max_storage_mb' => 'integer',
        'included_modules' => 'array',
        'is_active' => 'boolean',
        'is_popular' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'plan_id', 'id');
    }

    public function isUnlimitedUsers(): bool
    {
        return $this->max_users === -1;
    }

    public function isUnlimitedBranches(): bool
    {
        return $this->max_branches === -1;
    }

    public function isUnlimitedCustomers(): bool
    {
        return $this->max_customers === -1;
    }
}

