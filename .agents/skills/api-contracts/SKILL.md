---
name: api-contracts
description: Estandarización de endpoints RESTful, respuestas JSON, manejo de errores y versionamiento de la API.
---

# API Contracts Skill

Estándares de diseño de API REST para XPERTS CRM.

## Formato de Respuestas
1. **Éxito Estándar**:
```json
{
  "data": { ... },
  "message": "Operación exitosa"
}
```
2. **Listados Paginados**:
```json
{
  "data": [ ... ],
  "meta": { "current_page": 1, "last_page": 5, "total": 100 },
  "links": { "first": "...", "last": "..." }
}
```
3. **Manejo de Errores**:
```json
{
  "message": "Descripción amigable del error",
  "errors": { "field": ["Detalle de validación"] },
  "code": "ERROR_CODE"
}
```
4. **Encabezados Requeridos**:
   - `Authorization: Bearer <sanctum_token>`
   - `X-Tenant-ID: <tenant_id>`

