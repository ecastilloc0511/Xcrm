<?php

namespace App\Core\Models;

use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class TenantUser extends Model
{
    use BelongsToTenant, HasFactory, HasUuids;

    protected $table = 'tenant_users';

    protected $fillable = [
        'tenant_id',
        'user_id',
        'branch_id',
        'status',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(
            Role::class,
            'tenant_user_roles',
            'tenant_user_id',
            'role_id'
        );
    }

    public function hasPermission(string $permissionCode): bool
    {
        $roles = $this->roles()->with('permissions')->where(function ($query) {
            $query->whereNull('roles.tenant_id')->orWhere('roles.tenant_id', $this->tenant_id);
        })->get();
        foreach ($roles as $role) {
            if ($role->tenant_id === null && $role->is_system && $role->slug === 'admin') {
                return true;
            }
            if ($role->hasPermission($permissionCode)) {
                return true;
            }
        }

        return false;
    }
}
