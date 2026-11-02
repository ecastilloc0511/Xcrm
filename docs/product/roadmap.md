# Roadmap de Desarrollo por Fases — XPERTS CRM

## Fases del Proyecto

```mermaid
timeline
    title Hoja de Ruta de Implementación
    Fase 0 : Análisis y Preparación : Reglas persistentes : Skills globales : Documentación base
    Fase 1 : Núcleo SaaS : Registro de Tenants : Autenticación Sanctum : RBAC & Sucursales
    Fase 2 : Sistema de Módulos : Catálogo : Licenciamiento : Middleware de activación
    Fase 3 : Suscripciones : Planes comerciales : Control de límites : Períodos de gracia
    Fase 4 : CRM Core : Clientes y Contactos : Leads y Pipelines : Oportunidades y Cotizaciones
    Fase 5 : Módulos Empresariales : Facturación FEL_GT : Inventario : POS
    Fase 6 : Comunicaciones e IA : WhatsApp Business API : Agente de IA Comercial
```

---

## Detalle de Hitos Inmediatos

### Fase 0: Análisis y Preparación (Actual)
- [x] Diagnóstico de entorno local y versiones.
- [x] Instalación de skills globales requeridas.
- [x] Establecimiento de reglas persistentes (`AGENTS.md` / `GEMINI.md`).
- [x] Estructura inicial del repositorio y Git.
- [x] Documentación técnica inicial (Arquitectura, ERD, ADRs, Seguridad).

### Fase 1: Núcleo SaaS (Siguiente Paso)
- [ ] Scaffold de Backend Laravel 13 con configuración multi-tenant.
- [ ] Migraciones iniciales: `tenants`, `tenant_settings`, `users`, `tenant_users`, `roles`, `permissions`, `branches`.
- [ ] Seeders iniciales con roles y permisos estándar.
- [ ] Middleware `TenantResolutionMiddleware` y contexto `TenantContext`.
- [ ] Autenticación vía API con Laravel Sanctum (`/api/v1/auth/login`, `/me`).
- [ ] Pruebas automatizadas de aislamiento multi-tenant con Pest/PHPUnit.

