<?php

namespace App\Core\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Module extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'modules';

    protected $fillable = [
        'code',
        'name',
        'description',
        'category',
        'tier_minimum',
        'version',
        'is_core',
        'dependencies',
        'permissions',
        'status',
        'addon_price_monthly',
        'addon_price_annual',
        'requires_approval',
    ];

    protected $casts = [
        'is_core' => 'boolean',
        'dependencies' => 'array',
        'permissions' => 'array',
        'addon_price_monthly' => 'decimal:2',
        'addon_price_annual' => 'decimal:2',
        'requires_approval' => 'boolean',
    ];

    public function tenantModules(): HasMany
    {
        return $this->hasMany(TenantModule::class, 'module_id');
    }

    public function areDependenciesSatisfied(array $activeModuleCodes): bool
    {
        if (empty($this->dependencies)) {
            return true;
        }

        foreach ($this->dependencies as $depCode) {
            if (!in_array($depCode, $activeModuleCodes)) {
                return false;
            }
        }

        return true;
    }
}

