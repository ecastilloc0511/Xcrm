<?php

namespace App\Http\Controllers\Api\V1\Core;

use App\Core\Services\ModuleManager;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class ModuleController extends Controller
{
    public function __construct(
        protected ModuleManager $moduleManager
    ) {}

    public function index(Request $request): JsonResponse
    {
        $tenant = TenantContext::get();
        $modules = $this->moduleManager->getModulesForTenant($tenant);

        return response()->json([
            'success' => true,
            'data' => $modules,
        ]);
    }

    public function activate(Request $request, string $code): JsonResponse
    {
        $tenant = TenantContext::get();

        try {
            $tenantModule = $this->moduleManager->activateModule($tenant, strtoupper($code));

            return response()->json([
                'success' => true,
                'message' => "Módulo '{$code}' activado exitosamente.",
                'data' => [
                    'code' => $code,
                    'status' => $tenantModule->status,
                    'activated_at' => $tenantModule->activated_at?->toISOString(),
                ]
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'MODULE_ACTIVATION_FAILED',
                    'message' => $e->getMessage(),
                ]
            ], 422);
        }
    }

    public function deactivate(Request $request, string $code): JsonResponse
    {
        $tenant = TenantContext::get();

        try {
            $this->moduleManager->deactivateModule($tenant, strtoupper($code));

            return response()->json([
                'success' => true,
                'message' => "Módulo '{$code}' desactivado correctamente. La información de su empresa se mantiene intacta.",
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'MODULE_DEACTIVATION_FAILED',
                    'message' => $e->getMessage(),
                ]
            ], 422);
        }
    }

    public function sampleProtectedResource(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Acceso autorizado al módulo CRM_QUOTES.',
            'data' => [
                'quotes_count' => 0,
                'feature' => 'Generador de Cotizaciones FEL',
            ]
        ]);
    }
}

