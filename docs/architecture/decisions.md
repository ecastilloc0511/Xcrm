# Architecture Decision Records (ADRs) — XPERTS CRM

Este documento registra formalmente las decisiones arquitectónicas clave del proyecto.

---

## ADR-001: Adopción de Monolito Modular
- **Estado**: ACEPTADO
- **Fecha**: Noviembre 2026
- **Contexto**: El producto requiere alta cohesión funcional, velocidad de iteración y despliegues simplificados, evitando la sobrecarga de latencia y consistencia de microservicios en su etapa inicial.
- **Decisión**: Implementar un monolito modular en Laravel 13, organizando cada dominio en namespaces separados con contratos de comunicación basados en interfaces y eventos.
- **Consecuencias**:
  - *Positivas*: Transacciones ACID nativas entre agregados relacionados, desarrollo ágil, infraestructura simplificada con Docker.
  - *Mitigaciones*: Se prohíben llamadas cruzadas directas a tablas o modelos internos de otros módulos; solo se interactúa vía interfaces y DTOs.

---

## ADR-002: Estrategia de Persistencia Multi-Tenant (Discriminator Column con Global Scopes)
- **Estado**: ACEPTADO
- **Fecha**: Noviembre 2026
- **Contexto**: Se evaluaron tres opciones de multi-tenancy:
  1. Base de datos separada por tenant.
  2. Esquemas independientes por tenant.
  3. Base de datos compartida con columna `tenant_id` y Global Scopes automáticos.
- **Decisión**: Para el MVP y clientes estándar, se adopta **Base de datos compartida con discriminador `tenant_id` indexado compuesto**, reforzado mediante:
  - Trait `BelongsToTenant` con Global Scope automático obligatorio.
  - Restricciones compuestas `UNIQUE (tenant_id, ...)` y foreign keys vinculadas.
  - Resolución del tenant antes de cualquier consulta del pipeline.
- **Consecuencias**:
  - *Positivas*: Costo operativo mínimo, migraciones centralizadas instantáneas, facilidad para reportes globales del superadmin.
  - *Mitigaciones*: Pruebas negativas automáticas en CI/CD que garanticen que ninguna consulta omita el filtro de tenant.

---

## ADR-003: Autenticación con Laravel Sanctum y RBAC por Tenant
- **Estado**: ACEPTADO
- **Fecha**: Noviembre 2026
- **Contexto**: Los usuarios pueden pertenecer a múltiples empresas con diferentes roles y permisos en cada una de ellas.
- **Decisión**:
  - Autenticación mediante tokens Bearer con Laravel Sanctum.
  - Tabla asociativa `tenant_users` que vincula usuario y empresa.
  - Los roles y permisos se evalúan estrictamente dentro del contexto del tenant activo seleccionado (`tenant_user_roles`).
- **Consecuencias**:
  - Seguridad granular sin mezcla de privilegios entre empresas.

