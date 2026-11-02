# Estrategia Multi-Tenant — XPERTS CRM

## 1. Modelo de Identificación del Inquilino (Tenant Resolution)

La identificación del inquilino se ejecuta en la capa más temprana del pipeline HTTP mediante `TenantResolutionMiddleware`:

1. **Subdominio**: `https://{tenant_slug}.xpertscrm.com` (prioritario para acceso web).
2. **Dominio Personalizado**: `https://crm.miempresa.com` (mapeado en tabla `tenants.custom_domain`).
3. **Cabecera HTTP Segura**: `X-Tenant-ID: {uuid}` (verificada contra la membresía del usuario autenticado vía JWT/Sanctum).

```mermaid
sequenceDiagram
    autonumber
    actor User as Usuario / Cliente
    participant Gateway as Nginx / Edge
    participant Middleware as TenantResolutionMiddleware
    participant TenantContext as TenantContext (Singleton)
    participant Auth as Sanctum & TenantMembershipGuard
    participant Controller as Application Controller

    User->>Gateway: Request HTTP (Subdomain / Header)
    Gateway->>Middleware: Pasa Request
    Middleware->>Middleware: Resuelve Slug / Domain / Header
    alt Tenant no existe o está inactivo
        Middleware-->>User: 404 Not Found / 403 Tenant Suspended
    else Tenant Válido
        Middleware->>TenantContext: Inyecta Tenant Activo
        Middleware->>Auth: Valida Token & Membresía en Tenant
        alt Usuario no pertenece al Tenant
            Auth-->>User: 403 Forbidden (No Member)
        else Membresía Activa
            Auth->>Controller: Ejecuta acción bajo Tenant Scope
            Controller-->>User: Respuesta Aislada
        end
    end
```

---

## 2. Implementación de Aislamiento en el Modelo de Datos

### Trait `BelongsToTenant`
```php
namespace App\Core\Traits;

use App\Core\Scopes\TenantScope;
use App\Core\TenantContext;

trait BelongsToTenant
{
    public static function bootBelongsToTenant(): void
    {
        static::addGlobalScope(new TenantScope());

        static::creating(function ($model) {
            if (!$model->tenant_id && TenantContext::hasTenant()) {
                $model->tenant_id = TenantContext::id();
            }
        });
    }

    public function tenant()
    {
        return $this->belongsTo(\App\Core\Models\Tenant::class);
    }
}
```

### Global Scope `TenantScope`
```php
namespace App\Core\Scopes;

use App\Core\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;

class TenantScope implements Scope
{
    public function apply(Builder $builder, Model $model): void
    {
        if (TenantContext::hasTenant()) {
            $builder->where($model->getTable() . '.tenant_id', '=', TenantContext::id());
        }
    }
}
```

---

## 3. Aislamiento en Caché, Storage y Colas

- **Caché**: Todas las claves se almacenan con el namespace `cache:tenant_{tenant_id}:{key}`.
- **Storage**: Archivos protegidos bajo rutas `storage/tenants/{tenant_id}/uploads/{hash}.{ext}`.
- **Colas / Jobs**: Todo trabajo encolado implementa una interfaz `TenantAwareJob` que serializa el `tenant_id` y lo restaura al inicio de `handle()`.

