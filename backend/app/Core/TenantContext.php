<?php

namespace App\Core;

use App\Core\Models\Tenant;

class TenantContext
{
    protected static ?Tenant $currentTenant = null;

    public static function setTenant(?Tenant $tenant): void
    {
        static::$currentTenant = $tenant;
    }

    public static function get(): ?Tenant
    {
        return static::$currentTenant;
    }

    public static function getTenant(): ?Tenant
    {
        return static::$currentTenant;
    }

    public static function id(): ?string
    {
        return static::$currentTenant?->id;
    }

    public static function hasTenant(): bool
    {
        return static::$currentTenant !== null;
    }

    public static function clear(): void
    {
        static::$currentTenant = null;
    }
}

