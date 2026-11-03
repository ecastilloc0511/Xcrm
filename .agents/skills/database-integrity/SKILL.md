---
name: database-integrity
description: Convenciones de esquema, migraciones seguras, tipos monetarios y consistencia referencial en MySQL 8.4 LTS.
---

# Database Integrity Skill

Estándares de base de datos para XPERTS CRM.

## Reglas Mandatorias
1. **Tipos Monetarios**: Prohibido usar `float` o `double` para dinero. Usar siempre `decimal(15, 4)` o almacenar en centavos (`bigint`).
2. **Índices Compuestos**:
   - `(tenant_id, created_at)`
   - `(tenant_id, status)`
   - Restricciones compuestas `UNIQUE (tenant_id, code)` o `UNIQUE (tenant_id, slug)`.
3. **Transacciones Atómicas**: Toda operación financiera o multi-tabla debe ejecutarse dentro de `DB::transaction()`.
4. **Migraciones Seguras**: Cero migraciones destructivas en producción.

