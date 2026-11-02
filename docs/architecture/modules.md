# Sistema de Módulos Activables — XPERTS CRM

## 1. Concepto y Catálogo

El CRM está concebido como una plataforma modular extensible. Ninguna funcionalidad avanzada se acopla rígidamente al núcleo base; se registran como módulos activables por empresa según el plan o add-on adquirido.

### Estados de un Módulo por Tenant:
- `ACTIVE`: Habilitado y dentro de la fecha de vigencia de suscripción.
- `TRIAL`: Período de prueba activo con límites específicos.
- `SUSPENDED`: Suspendido por pago pendiente o cuota superada (datos intactos, solo lectura o bloqueo temporal).
- `INACTIVE`: Desactivado o no contratado (la información previa se preserva para reactivaciones futuras).

---

## 2. Manifiesto del Módulo (`module.json`)

Cada módulo incluye un archivo descriptor:

```json
{
  "code": "CRM_QUOTES",
  "name": "Cotizaciones Comerciales",
  "version": "1.0.0",
  "description": "Generación y seguimiento de cotizaciones con cálculo de impuestos y PDF",
  "tier_minimum": "PROFESSIONAL",
  "dependencies": ["CORE", "CRM_CLIENTS", "CRM_OPPORTUNITIES"],
  "permissions": [
    "crm.quotes.view",
    "crm.quotes.create",
    "crm.quotes.update",
    "crm.quotes.delete",
    "crm.quotes.export"
  ],
  "settings_schema": {
    "default_currency": {"type": "string", "default": "GTQ"},
    "tax_percentage": {"type": "number", "default": 12.0}
  }
}
```

---

## 3. Middleware de Licenciamiento (`CheckModuleActive`)

```php
namespace App\Core\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Core\TenantContext;

class CheckModuleActive
{
    public function handle(Request $request, Closure $next, string $moduleCode)
    {
        $tenant = TenantContext::get();

        if (!$tenant || !$tenant->hasActiveModule($moduleCode)) {
            return response()->json([
                'success' => false,
                'error' => [
                    'code' => 'MODULE_NOT_ACTIVE',
                    'message' => "El módulo '{$moduleCode}' no está activo para su empresa o no está contratado en su suscripción.",
                    'upgrade_url' => "/app/billing/plans"
                ]
            ], 403);
        }

        return $next($request);
    }
}
```

