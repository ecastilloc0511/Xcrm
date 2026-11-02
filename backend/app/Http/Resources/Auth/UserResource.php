<?php

namespace App\Http\Resources\Auth;

use App\Core\TenantContext;
use App\Http\Resources\Core\TenantResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $currentTenant = TenantContext::get();
        $membership = null;
        $roles = [];
        $permissions = [];

        if ($currentTenant) {
            $membership = $this->membershipInTenant($currentTenant->id);
            if ($membership) {
                $roles = $membership->roles->pluck('name', 'slug')->toArray();
                $permissions = $membership->roles->flatMap(fn ($r) => $r->permissions->pluck('code'))->unique()->values()->toArray();
            }
        }

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'current_tenant' => $currentTenant ? new TenantResource($currentTenant) : null,
            'roles' => $roles,
            'permissions' => $permissions,
            'available_tenants' => TenantResource::collection($this->tenants),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

