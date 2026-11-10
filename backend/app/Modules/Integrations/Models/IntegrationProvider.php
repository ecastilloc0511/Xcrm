<?php

namespace App\Modules\Integrations\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class IntegrationProvider extends Model
{
    use HasFactory;

    protected $table = 'integration_providers';

    protected $fillable = [
        'code',
        'name',
        'category',
        'description',
        'icon',
        'auth_type',
        'required_permissions',
        'supported_capabilities',
        'status',
    ];

    protected $casts = [
        'required_permissions' => 'array',
        'supported_capabilities' => 'array',
    ];

    public function tenantIntegrations(): HasMany
    {
        return $this->hasMany(TenantIntegration::class, 'provider_id');
    }
}

