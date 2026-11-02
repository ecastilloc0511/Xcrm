# AGENTS.md — Reglas Persistentes para XPERTS CRM

Este documento define las directrices arquitectónicas, de ingeniería y de seguridad obligatorias para cualquier agente o desarrollador que opere en el proyecto **XPERTS CRM**.

---

## 1. Identidad y Misión del Proyecto

- **Producto**: XPERTS CRM — Plataforma CRM SaaS empresarial multiempresa, modular y comercializable.
- **Empresa Desarrolladora**: XPERTS Developers.
- **Mercado Inicial**: Guatemala (Facturación FEL, soporte multimoneda con Quetzales GTQ / USD).
- **Mercado Futuro**: Latinoamérica e internacional.
- **Arquitectura Base**: Monolito Modular con estricta separación de dominios (Domain-Driven Design pragmático).

---

## 2. Principio Rector

> **SEGURIDAD > INTEGRIDAD DE DATOS > CORRECCIÓN FUNCIONAL > MANTENIBILIDAD > RENDIMIENTO > VELOCIDAD DE DESARROLLO**

Nunca consideres completada una funcionalidad únicamente porque se haya generado código. Una funcionalidad solo se considera terminada cuando cumple los criterios de la **Definición de Terminado (DoD)**:
1. Arquitectura modular y código limpio respetados.
2. Validaciones robustas en Form Requests y tipos estrictos.
3. Autorización y políticas por recurso (Policies/Gates).
4. Aislamiento de inquilinos (Tenant Isolation) verificado mediante pruebas negativas.
5. Pruebas automatizadas (Unitarias, Integración y E2E con Playwright cuando aplique).
6. Documentación técnica actualizada en `/docs`.
7. Ausencia de regresiones detectables.

---

## 3. Reglas Críticas de Seguridad Multi-Tenant (Zero-Leak)

1. **Aislamiento Estricto por Tenant**:
   - Todo modelo de negocio perteneciente a una empresa DEBE implementar el trait `BelongsToTenant` que inyecta automáticamente el Global Scope: `WHERE tenant_id = :current_tenant_id`.
   - Queda terminantemente prohibido utilizar `withoutGlobalScopes()` salvo en procesos administrativos de SuperAdmin auditados.
   - Si se consulta un recurso por ID que existe en la base de datos pero pertenece a otro inquilino, el sistema DEBE responder con `404 Not Found` (nunca `403 Forbidden`, para no filtrar la existencia del registro).
2. **Validación Cruzada de Relaciones Foráneas**:
   - Al crear o actualizar entidades relacionadas (`customer_id`, `opportunity_id`, `branch_id`), la validación DEBE comprobar que la entidad relacionada pertenezca al mismo `tenant_id`.
3. **Aislamiento en Recursos Compartidos**:
   - **Caché**: Claves obligatoriamente prefijadas: `cache:tenant_{id}:{key}`.
   - **Storage**: Archivos almacenados bajo `storage/tenants/{tenant_id}/...`.
   - **Colas / Jobs**: Todo Job debe serializar y restaurar el contexto del `tenant_id`.
   - **Websockets / Reverb**: Canales privados aislados por tenant (`private-tenant.{tenant_id}.*`).

---

## 4. Estándares de Arquitectura y Stack Tecnológico

### Backend (Laravel 13 + PHP 8.4)
- **Monolito Modular**: Módulos independientes bajo `Modules/{ModuleName}`.
- **Controladores Delgados (Thin Controllers)**: Los controladores solo reciben Form Requests, delegan a Servicios/Acciones de Dominio y retornan API Resources.
- **Transacciones Atómicas**: Toda operación financiera o que afecte múltiples tablas debe ejecutarse dentro de `DB::transaction()`.
- **Tipos Monetarios**: Prohibido usar flotantes (`float/double`) para importes de dinero; usar `decimal(15, 4)` o almacenar en centavos (`bigint`).
- **Autenticación y Tokens**: Laravel Sanctum con tokens de sesión revocables y expiración controlada.

### Frontend (Angular 22 + TypeScript + Tailwind CSS)
- **Standalone Components & Signals**: Componentes standalone reactivos y lazy loading estricto.
- **Arquitectura Feature-Based**: Módulos organizados por características en `src/app/`.
- **Seguridad en Frontend**: La seguridad se ejecuta en el backend. Los guards e interfaces de Angular solo adaptan la experiencia de usuario. Prohibido almacenar claves privadas o secretos en el bundle.
- **UI Profesional**: Interfaces limpias, sin gradientes excesivos ni dashboards genéricos de IA; optimizado para alta productividad empresarial.

### Base de Datos (MySQL 8.4 LTS)
- **Motor**: InnoDB, UTF8MB4.
- **Índices Compuestos**: Toda tabla de tenant debe incluir índices compuestos `(tenant_id, created_at)`, `(tenant_id, status)` y restricciones compuestas `UNIQUE (tenant_id, slug/code)`.
- **Migraciones Zero-Downtime**: Nuevas columnas deben ser `nullable()` o con valor `default` seguro. Prohibidas migraciones destructivas (`migrate:fresh`) sobre entornos de datos persistentes.

---

## 5. Skills del Proyecto

El proyecto cuenta con las siguientes skills globales y especializadas para guiar el desarrollo:
- `saas-architecture`: Directrices y límites arquitectónicos multiempresa.
- `tenant-security`: Procedimientos de verificación y prevención de fugas de datos.
- `module-development`: Ciclo de vida para crear nuevos módulos activables.
- `database-integrity`: Convenciones de esquema, migraciones seguras y consistencia.
- `quality-gates`: Criterios de aceptación, linters y suites de prueba obligatorias.
- `api-contracts`: Estandarización de endpoints REST, DTOs y esquemas OpenAPI.
- `security-audit`: Controles de seguridad OWASP Top 10 y auditoría de permisos.
- `documentation-standards`: Guía de documentación técnica, ADRs y diagramas.

