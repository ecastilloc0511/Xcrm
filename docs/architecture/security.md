# Modelo de Seguridad y Auditoría — XPERTS CRM

## 1. Principios de Seguridad

1. **Defense in Depth**: Múltiples capas de verificación (Network/WAF -> Rate Limiter -> Tenant Context -> Sanctum Auth -> Module License Guard -> RBAC Policy -> Form Request Validation -> DB Scopes).
2. **Principle of Least Privilege**: Los usuarios y tokens solo reciben permisos explícitos para las acciones requeridas.
3. **Zero Trust Multi-Tenant**: Ninguna solicitud confía en identificadores de empresa enviados libremente por el cliente sin validación criptográfica o de sesión.

---

## 2. Jerarquía de Roles y Permisos (RBAC Scoped por Tenant)

```mermaid
graph TD
    SuperAdmin[Superadministrador de Plataforma]
    TenantAdmin[Administrador Empresarial del Tenant]
    BranchAdmin[Administrador de Sucursal]
    Supervisor[Supervisor de Ventas]
    SalesAgent[Vendedor / Operador]
    Viewer[Usuario de Consulta]
    
    SuperAdmin -.->|Gestión Global & Planes| TenantAdmin
    TenantAdmin --> BranchAdmin
    BranchAdmin --> Supervisor
    Supervisor --> SalesAgent
    SalesAgent --> Viewer
```

### Roles y Alcances:
- **SuperAdmin**: Control de infraestructura, creación de tenants, administración de planes globales. No accede a la información comercial privada de los tenants salvo auditoría explícita y consentida.
- **TenantAdmin**: Control total dentro de su propia empresa (`tenant_id`). Crea usuarios, asigna roles, gestiona suscripción y sucursales.
- **SalesAgent / Operador**: Acceso limitado a sus propios prospectos o los asignados a su sucursal.

---

## 3. Matriz de Controles OWASP Top 10

| Vulnerabilidad | Mecanismo de Defensa en XPERTS CRM |
| :--- | :--- |
| **A01: Broken Access Control / IDOR** | Global Scopes obligatorios + Route Model Binding scoped a `tenant_id` + Policies de Laravel. |
| **A02: Cryptographic Failures** | Hash de contraseñas con Argon2id / Bcrypt + Tokens Sanctum sha256 + HTTPS estricto. |
| **A03: Injection (SQL / Command)** | 100% consultas parametrizadas con Eloquent / PDO. Prohibido código SQL concatenado. |
| **A04: Insecure Design** | Separación modular estricta, aislamiento de caché/storage y pruebas negativas de aislamiento en CI. |
| **A05: Security Misconfiguration** | Headers de seguridad (`X-Frame-Options`, `CSP`, `HSTS`), CORS estricto por dominio de tenant. |
| **A07: Identification & Auth Failures** | Rate limiting en `/auth/login` (5 intentos/min), bloqueo temporal por fuerza bruta, revocación instantánea. |
| **A08: Software and Data Integrity** | Validación estricta de extensiones y MIME real en subida de archivos; almacenamiento en S3 con nombres hasheados. |
| **A09: Security Logging & Monitoring** | Registro centralizado en `audit_logs` con `[tenant_id, user_id, action, resource, ip, timestamp]`. |

