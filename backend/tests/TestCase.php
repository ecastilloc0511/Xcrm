<?php

namespace Tests;

use App\Core\Models\Role;
use App\Core\Models\TenantUser;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** Explicit administrator fixture for existing functional regression scenarios. */
    protected function createAuthorizedMembership(array $attributes): TenantUser
    {
        $membership = TenantUser::create($attributes);
        $role = Role::firstOrCreate(
            ['slug' => 'admin', 'tenant_id' => null],
            ['name' => 'Administrador de Empresa', 'is_system' => true]
        );
        $membership->roles()->syncWithoutDetaching([$role->id]);

        return $membership;
    }
}
