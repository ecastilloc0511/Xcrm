<?php

namespace App\Core\Middleware;

use App\Core\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckModuleActive
{
    /**
     * Handle an incoming request and verify the required module is active for the current tenant.
     */
    public function handle(Request $request, Closure $next, string $moduleCode): Response
    {
        $tenant = TenantContext::get();

        if (!$tenant) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'TENANT_REQUIRED',
                    'message' => 'Esta operación requiere un contexto de empresa activo.',
                ]
            ], 400);
        }

        if (!$tenant->hasActiveModule($moduleCode)) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'MODULE_NOT_ACTIVE',
                    'message' => "El módulo '{$moduleCode}' no está activo para su empresa o no está contratado en su suscripción.",
                    'upgrade_url' => '/app/billing/plans',
                ]
            ], 403);
        }

        return $next($request);
    }
}

