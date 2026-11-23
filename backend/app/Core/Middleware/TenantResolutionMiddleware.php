<?php

namespace App\Core\Middleware;

use App\Core\Models\Tenant;
use App\Core\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class TenantResolutionMiddleware
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $tenant = $this->resolveTenant($request);

        if ($tenant) {
            if (!$tenant->isActive()) {
                return response()->json([
                    'success' => false,
                    'error' => [
                        'code' => 'TENANT_SUSPENDED',
                        'message' => 'La cuenta de esta empresa se encuentra suspendida o su período de prueba ha vencido.',
                    ]
                ], 403);
            }

            TenantContext::setTenant($tenant);
        }

        try {
            return $next($request);
        } finally {
            // Limpieza estricta del contexto al finalizar el ciclo de vida, incluso ante excepciones
            TenantContext::clear();
        }
    }

    protected function resolveTenant(Request $request): ?Tenant
    {
        // 1. Check X-Tenant-ID header (UUID or slug)
        $tenantHeader = $request->header('X-Tenant-ID');
        if ($tenantHeader) {
            return Tenant::where('id', $tenantHeader)
                ->orWhere('slug', $tenantHeader)
                ->first();
        }

        // 2. Check Host / Subdomain
        $host = $request->getHost();
        
        // Custom domain lookup
        $tenantByCustomDomain = Tenant::where('custom_domain', $host)->first();
        if ($tenantByCustomDomain) {
            return $tenantByCustomDomain;
        }

        // Subdomain lookup (e.g. empresa.xpertscrm.com)
        $parts = explode('.', $host);
        if (count($parts) >= 3) {
            $subdomain = $parts[0];
            if (!in_array($subdomain, ['www', 'api', 'app', 'admin', 'mail'])) {
                return Tenant::where('slug', $subdomain)->first();
            }
        }

        return null;
    }
}

