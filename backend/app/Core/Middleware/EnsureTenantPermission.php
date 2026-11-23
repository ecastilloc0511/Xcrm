<?php

namespace App\Core\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantPermission
{
    public function handle(Request $request, Closure $next): Response
    {
        $membership = $request->attributes->get('tenant_membership');
        abort_unless($membership, 403);
        // Platform routes retain their separate superadministrator check.
        if ($request->is('api/v1/admin/*')) {
            return $next($request);
        }
        $permission = $this->permission($request);
        abort_unless($membership->hasPermission($permission), 403, 'No tiene permiso para esta acción.');

        return $next($request);
    }

    private function permission(Request $request): string
    {
        $path = preg_replace('#^api/v1/#', '', $request->path());
        $read = $request->isMethod('GET');
        $segments = explode('/', $path);
        $resource = $segments[1] ?? '';
        if ($segments[0] === 'crm') {
            $base = ['customers' => 'crm.clients', 'leads' => 'crm.leads',
                'opportunities' => 'crm.opportunities', 'quotes' => 'crm.quotes',
                'activities' => 'crm.activities', 'pipelines' => 'crm.pipelines'][$resource] ?? 'crm.quotes';
            if (str_contains($path, '/export')) {
                return $base.'.export';
            }
            if (str_contains($path, '/import')) {
                return $base.'.create';
            }
            if (str_ends_with($path, '/convert')) {
                return $base.'.convert';
            }
            if ($resource === 'activities') {
                return $base.'.manage';
            }
            if ($read) {
                return $base.'.view';
            }
            if ($resource === 'opportunities') {
                return $base.'.manage';
            }
            if ($request->isMethod('DELETE')) {
                return $base.'.delete';
            }
            if ($request->isMethod('PUT') || $request->isMethod('PATCH')) {
                return $base.'.update';
            }

            return $base.(count($segments) === 2 ? '.create' : '.manage');
        }

        return match ($segments[0]) {
            'tenants', 'branding', 'widgets', 'templates' => 'tenant.settings.'.($read ? 'view' : 'update'),
            'subscriptions', 'modules', 'integrations' => 'tenant.settings.update',
            'branches' => 'branches.'.($read ? 'view' : 'manage'),
            'fiscal' => str_contains($path, '/config') || str_contains($path, '/test-connection')
                ? 'tenant.settings.update' : 'fiscal.fel.'.($read ? 'view' : 'emit'),
            'inventory' => 'inventory.'.(str_contains($path, 'adjust-stock') ? 'stock.adjust' : 'products.'.($read ? 'view' : 'manage')),
            'dashboard' => 'reports.view',
            'admin' => 'platform.admin',
            default => $segments[0].'.'.($read ? 'view' : 'manage'),
        };
    }
}
