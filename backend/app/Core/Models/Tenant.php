<?php

namespace App\Core\Models;

use App\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Tenant extends Model
{
    use HasFactory, HasUuids, SoftDeletes;

    protected $table = 'tenants';

    protected $fillable = [
        'slug',
        'commercial_name',
        'legal_name',
        'tax_id',
        'custom_domain',
        'status',
        'currency',
        'timezone',
        'settings',
        'trial_ends_at',
    ];

    protected $casts = [
        'settings' => 'array',
        'trial_ends_at' => 'datetime',
    ];

    public function isActive(): bool
    {
        return $this->status === 'active' || ($this->status === 'trial' && ($this->trial_ends_at === null || $this->trial_ends_at->isFuture()));
    }

    public function branches(): HasMany
    {
        return $this->hasMany(Branch::class, 'tenant_id');
    }

    public function tenantUsers(): HasMany
    {
        return $this->hasMany(TenantUser::class, 'tenant_id');
    }

    public function users(): HasManyThrough
    {
        return $this->hasManyThrough(
            User::class,
            TenantUser::class,
            'tenant_id',
            'id',
            'id',
            'user_id'
        );
    }

    public function roles(): HasMany
    {
        return $this->hasMany(Role::class, 'tenant_id');
    }

    public function auditLogs(): HasMany
    {
        return $this->hasMany(AuditLog::class, 'tenant_id');
    }

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'tenant_id');
    }

    public function subscription(): HasOne
    {
        return $this->hasOne(Subscription::class, 'tenant_id')->latestOfMany();
    }

    public function branding(): HasOne
    {
        return $this->hasOne(TenantBranding::class, 'tenant_id');
    }

    public function brandingAssets(): HasMany
    {
        return $this->hasMany(TenantBrandingAsset::class, 'tenant_id');
    }

    public function tenantModules(): HasMany
    {
        return $this->hasMany(TenantModule::class, 'tenant_id');
    }

    public function modules(): BelongsToMany
    {
        return $this->belongsToMany(
            Module::class,
            'tenant_modules',
            'tenant_id',
            'module_id'
        )->withPivot(['status', 'activated_at', 'expires_at', 'settings']);
    }

    public function hasActiveModule(string $moduleCode): bool
    {
        // Core is always available
        if ($moduleCode === 'CORE') {
            return true;
        }

        $tenantModule = $this->tenantModules()
            ->whereHas('module', fn ($q) => $q->where('code', $moduleCode))
            ->first();

        return $tenantModule?->isActive() ?? false;
    }

    public function activeModuleCodes(): array
    {
        $codes = $this->tenantModules()
            ->whereIn('status', ['active', 'trial'])
            ->where(function ($q) {
                $q->whereNull('expires_at')
                  ->orWhere('expires_at', '>', now());
            })
            ->with('module')
            ->get()
            ->pluck('module.code')
            ->filter()
            ->values()
            ->toArray();

        if (!in_array('CORE', $codes)) {
            $codes[] = 'CORE';
        }

        return $codes;
    }

    public function felConfig(): HasOne
    {
        return $this->hasOne(\App\Modules\Fiscal\Models\CompanyFelConfig::class, 'tenant_id');
    }

    public function felDocuments(): HasMany
    {
        return $this->hasMany(\App\Modules\Fiscal\Models\FelDocument::class, 'tenant_id');
    }
}
