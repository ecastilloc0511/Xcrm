# Tenant & Modular Architecture Rules

1. **Aislamiento Multi-Tenant Absoluto**:
   - Todo modelo de negocio perteneciente a una empresa DEBE implementar el trait `BelongsToTenant`.
   - Si se consulta un recurso por ID que pertenece a otro inquilino, el sistema DEBE responder con `404 Not Found`.

2. **Monolito Modular**:
   - Módulos independientes bajo `backend/app/Modules/{ModuleName}`.
   - Protección de endpoints mediante `module.active:{MODULE_CODE}`.

3. **Tipos Monetarios e Integridad de Datos**:
   - Prohibido usar flotantes (`float/double`) para dinero; usar `decimal(15, 4)` o centavos (`bigint`).
   - Transacciones atómicas con `DB::transaction()` en operaciones multi-tabla.

4. **Frontend Moderno**:
   - Angular Standalone Components, Signals y Tailwind CSS.
   - Seguridad y autorización resueltas en el backend; frontend solo adapta la experiencia.

