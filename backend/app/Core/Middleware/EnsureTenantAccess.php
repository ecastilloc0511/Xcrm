<?php

namespace App\Core\Middleware;

use App\Core\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantAccess
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $tenant = TenantContext::get();

        if (! $tenant) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'TENANT_REQUIRED',
                    'message' => 'Esta operación requiere especificar el identificador de la empresa (cabecera X-Tenant-ID o subdominio).',
                ],
            ], 400);
        }

        $user = $request->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'UNAUTHORIZED',
                    'message' => 'No autenticado.',
                ],
            ], 401);
        }

        $membership = $user->membershipInTenant($tenant->id);

        if (! $membership || $membership->status !== 'active') {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'NOT_A_TENANT_MEMBER',
                    'message' => 'No tiene acceso o membresía activa en la empresa solicitada.',
                ],
            ], 403);
        }

        // Attach membership to request for controller consumption
        $request->attributes->set('tenant_membership', $membership);

        return app(EnsureTenantPermission::class)->handle($request, $next);
    }
}
