<?php

namespace App\Core\Controllers;

use App\Core\Services\AdminPackageModuleService;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminPackageModuleController extends Controller
{
    public function __construct(
        protected AdminPackageModuleService $adminService
    ) {}

    /**
     * List packages/plans with pricing.
     */
    public function getPackages(): JsonResponse
    {
        $packages = $this->adminService->getPackages();

        return response()->json([
            'success' => true,
            'data' => $packages,
        ]);
    }

    /**
     * Update package/plan pricing (Superadmin).
     */
    public function updatePackagePrice(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'price_monthly' => 'required|numeric|min:0',
            'price_annual' => 'required|numeric|min:0',
            'currency' => 'nullable|string|max:10',
        ]);

        $plan = $this->adminService->updatePackagePrice(
            $id,
            (float) $validated['price_monthly'],
            (float) $validated['price_annual'],
            $validated['currency'] ?? null
        );

        return response()->json([
            'success' => true,
            'message' => "Precios del paquete '{$plan->name}' actualizados exitosamente.",
            'data' => $plan,
        ]);
    }

    /**
     * List all addon modules with pricing.
     */
    public function getAddonModules(): JsonResponse
    {
        $modules = $this->adminService->getAddonModules();

        return response()->json([
            'success' => true,
            'data' => $modules,
        ]);
    }

    /**
     * Update addon module pricing (Superadmin).
     */
    public function updateModulePrice(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'addon_price_monthly' => 'required|numeric|min:0',
            'addon_price_annual' => 'required|numeric|min:0',
            'requires_approval' => 'nullable|boolean',
        ]);

        $module = $this->adminService->updateModulePrice(
            $id,
            (float) $validated['addon_price_monthly'],
            (float) $validated['addon_price_annual'],
            $validated['requires_approval'] ?? true
        );

        return response()->json([
            'success' => true,
            'message' => "Precio adicional para módulo '{$module->name}' actualizado.",
            'data' => $module,
        ]);
    }

    /**
     * List pending module activation requests (Superadmin).
     */
    public function getPendingRequests(): JsonResponse
    {
        $requests = $this->adminService->getPendingRequests();

        return response()->json([
            'success' => true,
            'data' => $requests,
        ]);
    }

    /**
     * Tenant requests module activation.
     */
    public function requestActivation(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();

        $validated = $request->validate([
            'module_id' => 'required|string|exists:modules,id',
            'notes' => 'nullable|string|max:500',
        ]);

        $result = $this->adminService->requestModuleActivation(
            $tenantId,
            $validated['module_id'],
            $validated['notes'] ?? null
        );

        $msg = $result->status === 'pending_approval'
            ? 'Solicitud de activación enviada al Superadministrador para su autorización.'
            : 'Módulo activado exitosamente.';

        return response()->json([
            'success' => true,
            'message' => $msg,
            'data' => $result,
        ], 201);
    }

    /**
     * Superadmin authorizes and activates module.
     */
    public function authorizeActivation(Request $request, string $tenantModuleId): JsonResponse
    {
        $user = $request->user();
        $customPrice = $request->filled('custom_price') ? (float) $request->input('custom_price') : null;

        $tenantModule = $this->adminService->authorizeModuleActivation(
            $tenantModuleId,
            $user?->id,
            $customPrice
        );

        return response()->json([
            'success' => true,
            'message' => "Módulo autorizado y activado para la empresa.",
            'data' => $tenantModule,
        ]);
    }

    /**
     * Superadmin rejects module request.
     */
    public function rejectActivation(Request $request, string $tenantModuleId): JsonResponse
    {
        $reason = $request->input('reason');

        $tenantModule = $this->adminService->rejectModuleActivation($tenantModuleId, $reason);

        return response()->json([
            'success' => true,
            'message' => "Solicitud de módulo rechazada.",
            'data' => $tenantModule,
        ]);
    }
}

