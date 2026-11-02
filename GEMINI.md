# GEMINI.md — Directrices de Desarrollo para XPERTS CRM

Este archivo complementa `AGENTS.md` para entornos de agentes basados en Gemini / Antigravity.

## Resumen Ejecutivo de Reglas

1. **Aislamiento Multi-Tenant Absoluto**: Cada consulta a base de datos debe estar acotada al `tenant_id` resuelto. Nunca saltar el tenant scope.
2. **Monolito Modular**: Mantener la separación de dominios entre el Core SaaS y los Módulos de Negocio.
3. **Pruebas Obligatorias**: No reportar tareas terminadas sin pruebas unitarias o de integración ejecutadas y superadas.
4. **Skills Especializadas**: Utilizar las skills `saas-architecture`, `tenant-security`, `module-development`, `database-integrity`, `quality-gates`, `api-contracts`, `security-audit` y `documentation-standards`.
5. **Documentación Viva**: Mantener actualizados los documentos en `/docs` ante cada decisión o módulo completado.

