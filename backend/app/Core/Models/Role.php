<?php

namespace App\Core\Models;

use App\Core\Scopes\TenantScope;
use App\Core\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Role extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'roles';

    protected $fillable = [
        'tenant_id',
        'name',
        'slug',
        'description',
        'is_system',
    ];

    protected $casts = [
        'is_system' => 'boolean',
    ];

    protected static function booted(): void
    {
        // For roles, a role can belong to the current tenant OR be a global system role (tenant_id IS NULL)
        static::addGlobalScope('tenant_or_global', function (Builder $builder) {
            if (TenantContext::hasTenant()) {
                $builder->where(function (Builder $query) {
                    $query->where('roles.tenant_id', '=', TenantContext::id())
                          ->orWhereNull('roles.tenant_id');
                });
            }
        });

        static::creating(function ($model) {
            if (empty($model->tenant_id) && !$model->is_system && TenantContext::hasTenant()) {
                $model->tenant_id = TenantContext::id();
            }
        });
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function permissions(): BelongsToMany
    {
        return $this->belongsToMany(
            Permission::class,
            'role_permissions',
            'role_id',
            'permission_id'
        );
    }

    public function tenantUsers(): BelongsToMany
    {
        return $this->belongsToMany(
            TenantUser::class,
            'tenant_user_roles',
            'role_id',
            'tenant_user_id'
        );
    }

    public function hasPermission(string $permissionCode): bool
    {
        return $this->permissions->contains('code', $permissionCode);
    }
}

