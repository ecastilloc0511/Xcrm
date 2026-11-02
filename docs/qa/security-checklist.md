# Lista de Verificación de Seguridad (Security Checklist) — XPERTS CRM

## Checklist Pre-Entrega de Módulos (Definition of Done de Seguridad)

### 1. Aislamiento Multi-Tenant
- [ ] ¿El modelo Eloquent utiliza el trait `BelongsToTenant`?
- [ ] ¿La migración incluye índice compuesto `(tenant_id, created_at)` o `(tenant_id, status)`?
- [ ] ¿Las restricciones `UNIQUE` incluyen la columna `tenant_id`?
- [ ] ¿Existen pruebas negativas automatizadas comprobando que otro tenant recibe 404 al intentar acceder a los recursos?
- [ ] ¿Las llamadas a caché utilizan prefijos `cache:tenant_{tenant_id}:{key}`?
- [ ] ¿Los archivos subidos se almacenan bajo la ruta aislada del tenant?

### 2. Autenticación y Autorización
- [ ] ¿La ruta está protegida por middleware `auth:sanctum`?
- [ ] ¿El Form Request o Policy verifica el permiso granular correspondiente (`can('crm.leads.create')`)?
- [ ] ¿El endpoint valida que el módulo al que pertenece esté contratado y activo (`CheckModuleActive`)?
- [ ] ¿Se previene la escalada de privilegios (los usuarios no pueden asignarse roles superiores a su propio rango)?

### 3. Integridad de Entradas y Datos
- [ ] ¿Todas las entradas se validan estrictamente mediante Form Requests dedicados?
- [ ] ¿Se prohíbe la asignación masiva insegura (`$guarded = []` está prohibido en favor de `$fillable` explícito)?
- [ ] ¿Los importes monetarios se manejan como `decimal(15, 4)` o centavos y nunca con tipos de coma flotante (`float`)?
- [ ] ¿Toda operación multientidad está envuelta en `DB::transaction()`?

### 4. Sanitización y Auditoría
- [ ] ¿Las operaciones sensibles quedan registradas en `audit_logs` con `tenant_id` y `user_id`?
- [ ] ¿Los logs del sistema están limpios de contraseñas, tokens y datos personales confidenciales?

