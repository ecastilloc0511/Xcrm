---
name: security-audit
description: Auditoría de seguridad OWASP Top 10, validación de permisos RBAC y sanitización de entradas.
---

# Security Audit Skill

Políticas de seguridad y auditoría continua para XPERTS CRM.

## Controles Críticos
1. **RBAC y Políticas**: Cada endpoint debe verificar permisos explícitos mediante políticas (`Policy`) o middleware de roles/permisos.
2. **Sanitización de Datos**: Form Requests con reglas estrictas de validación (`string|max:255`, `email`, `numeric`, `in:valores`).
3. **Audit Trails**: Registro en `audit_logs` para acciones críticas (creación, edición, eliminación, cambios de estado y accesos sensibles).
4. **Protección contra Inyección**: Uso exclusivo de Eloquent ORM o sentencias preparadas de PDO.

