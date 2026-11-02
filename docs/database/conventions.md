# Convenciones de Base de Datos — XPERTS CRM

## 1. Motores y Tipos de Datos
- **Motor**: MySQL 8.4 LTS InnoDB.
- **Juego de Caracteres**: `utf8mb4` con cotejamiento `utf8mb4_unicode_ci`.
- **Claves Primarias**: `UUID v7` o `ULID` (ordenados en el tiempo) o `bigIncrements` según rendimiento. Para entidades expuestas en API se usa `UUID` para mitigar enumeración secuencial.
- **Valores Monetarios**: Almacenados en `decimal(15, 4)` o en enteros como centavos (`bigint`). Prohibido `float/double`.
- **Fechas**: Siempre con zona horaria UTC (`timestamp` con `useCurrent()`).

---

## 2. Índices Compuestos Obligatorios para Multi-Tenancy

Toda tabla vinculada a un tenant DEBE incluir:
1. `INDEX (tenant_id, created_at)`: Para optimizar paginaciones por defecto.
2. `INDEX (tenant_id, status)`: Para filtros de estado.
3. `INDEX (tenant_id, id)` o clave primaria compuesta cuando sea aplicable.

### Unicidad en Tablas Multi-Tenant
Las restricciones de unicidad NUNCA son globales a la tabla. Siempre incluyen el `tenant_id`:
```sql
-- CORRECTO:
ALTER TABLE customers ADD CONSTRAINT uq_customers_tenant_code UNIQUE (tenant_id, code);

-- PROHIBIDO:
ALTER TABLE customers ADD CONSTRAINT uq_customers_code UNIQUE (code);
```

---

## 3. Políticas de Migración Segura (Zero-Downtime)
1. Prohibido ejecutar `php artisan migrate:fresh` en entornos persistentes.
2. Nuevas columnas deben agregarse como `nullable()` o con un valor `default` explícito seguro.
3. Las eliminaciones de columnas se efectúan en dos fases:
   - Fase 1: Ignorar la columna en la capa de modelos (código).
   - Fase 2: Ejecutar la migración de eliminación una vez verificado que ningún pod/worker activo la requiere.

