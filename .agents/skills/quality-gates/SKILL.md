---
name: quality-gates
description: Criterios de aceptación, Definition of Done y suites de pruebas obligatorias antes de dar por terminada una tarea.
---

# Quality Gates Skill

Control de calidad previo a la finalización de cualquier slice o funcionalidad.

## Criterios de Aceptación (DoD)
1. **Pruebas Unitarias e Integración**: Cada slice debe contar con pruebas automatizadas que cubran:
   - Happy path (creación, edición, consulta).
   - Tenant isolation (pruebas negativas garantizando 404 en recursos de otros tenants).
   - Module gating (verificación de 403 cuando el módulo está inactivo).
2. **Frontend Compilación Limpia**: `npm run build` sin errores ni advertencias críticas.
3. **Validación de Tipos y DTOs**: TypeScript estricto en el frontend y `FormRequest` tipados en el backend.

