<?php

namespace App\Core\Services;

use App\Core\Models\Module;
use App\Core\Models\Tenant;
use App\Core\Models\TenantModule;
use DateTimeInterface;
use InvalidArgumentException;

class ModuleManager
{
    /**
     * Activate a module for a given tenant.
     *
     * @throws InvalidArgumentException
     */
    public function activateModule(
        Tenant $tenant,
        string $moduleCode,
        ?DateTimeInterface $expiresAt = null,
        ?array $settings = null
    ): TenantModule {
        $module = Module::where('code', $moduleCode)->first();

        if (!$module) {
            throw new InvalidArgumentException("El módulo con código '{$moduleCode}' no existe en el catálogo.");
        }

        // Validate dependencies
        $activeCodes = $tenant->activeModuleCodes();
        if (!$module->areDependenciesSatisfied($activeCodes)) {
            $missing = array_diff($module->dependencies ?? [], $activeCodes);
            throw new InvalidArgumentException(
                "No se puede activar el módulo '{$module->name}'. Faltan las siguientes dependencias activas: " . implode(', ', $missing)
            );
        }

        $tenantModule = TenantModule::updateOrCreate(
            [
                'tenant_id' => $tenant->id,
                'module_id' => $module->id,
            ],
            [
                'status' => 'active',
                'activated_at' => now(),
                'expires_at' => $expiresAt,
                'settings' => $settings,
            ]
        );

        return $tenantModule;
    }

    /**
     * Deactivate a module for a tenant (preserves business data).
     */
    public function deactivateModule(Tenant $tenant, string $moduleCode): void
    {
        $module = Module::where('code', $moduleCode)->first();

        if (!$module) {
            throw new InvalidArgumentException("El módulo con código '{$moduleCode}' no existe en el catálogo.");
        }

        if ($module->is_core) {
            throw new InvalidArgumentException("El módulo central (CORE) no puede ser desactivado.");
        }

        $tenantModule = TenantModule::where('tenant_id', $tenant->id)
            ->where('module_id', $module->id)
            ->first();

        if ($tenantModule) {
            $tenantModule->update(['status' => 'inactive']);
        }
    }

    /**
     * List all modules annotated with their status for the specified tenant.
     */
    public function getModulesForTenant(Tenant $tenant)
    {
        $activeCodes = $tenant->activeModuleCodes();
        $allModules = Module::orderBy('category')->orderBy('name')->get();

        return $allModules->map(function (Module $module) use ($tenant, $activeCodes) {
            $tenantModule = $tenant->tenantModules->firstWhere('module_id', $module->id);

            return [
                'id' => $module->id,
                'code' => $module->code,
                'name' => $module->name,
                'description' => $module->description,
                'category' => $module->category,
                'tier_minimum' => $module->tier_minimum,
                'version' => $module->version,
                'is_core' => (bool) $module->is_core,
                'dependencies' => $module->dependencies ?? [],
                'permissions' => $module->permissions ?? [],
                'is_active' => in_array($module->code, $activeCodes),
                'status' => $tenantModule?->status ?? 'unsubscribed',
                'expires_at' => $tenantModule?->expires_at?->toISOString(),
            ];
        });
    }
}

