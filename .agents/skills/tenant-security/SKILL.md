---
name: tenant-security
description: Prevención estricta de fugas de datos entre empresas (Zero-Data-Leak) y aislamiento multi-inquilino.
---

# Tenant Security Skill

Reglas y controles de aislamiento de inquilinos en XPERTS CRM.

## Reglas Mandatorias
1. **BelongsToTenant**: Todo modelo de tenant debe incorporar el trait `BelongsToTenant`.
2. **Respuesta 404 en Violaciones de Aislamiento**: Consultar un ID de otro tenant DEBE responder con `404 Not Found`, nunca `403 Forbidden` ni revelar metadatos.
3. **Validación Cruzada Foránea**: Foreign keys (`customer_id`, `pipeline_id`, `branch_id`) deben validarse garantizando pertenencia al `tenant_id` en contexto.
4. **Almacenamiento y Caché Aislados**:
   - `storage/tenants/{tenant_id}/...`
   - Claves de caché prefijadas con `cache:tenant_{tenant_id}:...`
   - Jobs en colas deben restaurar el contexto del tenant.

