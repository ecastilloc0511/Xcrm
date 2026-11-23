<?php

namespace App\Core\Services;

use App\Core\Models\Module;
use App\Core\Models\Plan;
use App\Core\Models\Tenant;
use App\Core\Models\TenantModule;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class AdminPackageModuleService
{
    /**
     * Get all subscription plans / packages with details.
     */
    public function getPackages(): Collection
    {
        return Plan::withCount('subscriptions')
            ->orderBy('sort_order', 'asc')
            ->get();
    }

    /**
     * Update package / plan pricing (Superadmin only).
     */
    public function updatePackagePrice(string $planId, float $priceMonthly, float $priceAnnual, ?string $currency = null): Plan
    {
        $plan = Plan::findOrFail($planId);

        $plan->update([
            'price_monthly' => $priceMonthly,
            'price_annual' => $priceAnnual,
            'currency' => $currency ?? $plan->currency,
        ]);

        return $plan;
    }

    /**
     * Get all modules with their addon pricing and pending requests.
     */
    public function getAddonModules(): Collection
    {
        return Module::withCount([
            'tenantModules as active_tenants_count' => function ($q) {
                $q->where('status', 'active');
            },
            'tenantModules as pending_requests_count' => function ($q) {
                $q->where('status', 'pending_approval');
            },
        ])->get();
    }

    /**
     * Update addon module pricing (Superadmin only).
     */
    public function updateModulePrice(string $moduleId, float $priceMonthly, float $priceAnnual, bool $requiresApproval = true): Module
    {
        $module = Module::findOrFail($moduleId);

        $module->update([
            'addon_price_monthly' => $priceMonthly,
            'addon_price_annual' => $priceAnnual,
            'requires_approval' => $requiresApproval,
        ]);

        return $module;
    }

    /**
     * List all pending module activation requests awaiting Superadmin authorization.
     */
    public function getPendingRequests(): Collection
    {
        return TenantModule::where('status', 'pending_approval')
            ->with(['module', 'tenant'])
            ->orderBy('requested_at', 'desc')
            ->get();
    }

    /**
     * Tenant requests activation of an additional module.
     */
    public function requestModuleActivation(string $tenantId, string $moduleId, ?string $notes = null): TenantModule
    {
        $module = Module::findOrFail($moduleId);

        $tenantModule = TenantModule::firstOrNew([
            'tenant_id' => $tenantId,
            'module_id' => $moduleId,
        ]);

        if ($module->requires_approval) {
            $tenantModule->status = 'pending_approval';
            $tenantModule->requested_at = Carbon::now();
            $tenantModule->notes = $notes;
            $tenantModule->addon_price_applied = $module->addon_price_monthly;
            $tenantModule->save();
        } else {
            // Auto-activate if no approval needed
            $tenantModule->status = 'active';
            $tenantModule->activated_at = Carbon::now();
            $tenantModule->addon_price_applied = $module->addon_price_monthly;
            $tenantModule->save();
        }

        return $tenantModule->load(['module', 'tenant']);
    }

    /**
     * Superadmin grants authorization and activates an additional module.
     */
    public function authorizeModuleActivation(string $tenantModuleId, ?string $approvedBy = null, ?float $customPrice = null): TenantModule
    {
        $tenantModule = TenantModule::with('module')->findOrFail($tenantModuleId);

        $priceApplied = $customPrice !== null ? $customPrice : ($tenantModule->module->addon_price_monthly ?? 0.00);

        $tenantModule->update([
            'status' => 'active',
            'approved_by' => $approvedBy,
            'approved_at' => Carbon::now(),
            'activated_at' => Carbon::now(),
            'addon_price_applied' => $priceApplied,
        ]);

        return $tenantModule->load(['module', 'tenant']);
    }

    /**
     * Superadmin rejects a module activation request.
     */
    public function rejectModuleActivation(string $tenantModuleId, ?string $reason = null): TenantModule
    {
        $tenantModule = TenantModule::findOrFail($tenantModuleId);

        $tenantModule->update([
            'status' => 'rejected',
            'notes' => $reason ? "Rechazado: {$reason}" : 'Solicitud no autorizada por el Superadministrador.',
        ]);

        return $tenantModule->load(['module', 'tenant']);
    }
}

