<?php

namespace App\Core\Services;

use App\Core\Models\AuditLog;
use App\Core\TenantContext;

class AuditService
{
    /**
     * Registra un evento de auditoría empresarial con aislamiento estricto de tenant.
     */
    public static function record(
        string $action,
        string $resource,
        ?string $resourceId = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?string $tenantId = null
    ): ?AuditLog {
        $resolvedTenantId = $tenantId ?? (TenantContext::hasTenant() ? TenantContext::id() : null);

        if (!$resolvedTenantId) {
            return null;
        }

        return AuditLog::create([
            'tenant_id' => $resolvedTenantId,
            'user_id' => auth()->id(),
            'action' => $action,
            'resource' => $resource,
            'resource_id' => $resourceId,
            'old_values' => $oldValues,
            'new_values' => $newValues,
            'ip_address' => request()->ip(),
            'user_agent' => substr((string)request()->userAgent(), 0, 255),
            'created_at' => now(),
        ]);
    }
}

