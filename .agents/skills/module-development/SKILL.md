---
name: module-development
description: Creación estandarizada, ciclo de vida y control de activación/desactivación de módulos en XPERTS CRM.
---

# Module Development Skill

Directrices para la creación y gestión de módulos de negocio en XPERTS CRM.

## Estructura de Módulo
```
backend/app/Modules/{ModuleName}/
├── Controllers/
├── Models/
├── Requests/
├── Resources/
└── Services/
```

## Control de Acceso y Activación
- Registrar el módulo en la tabla `modules` mediante seeders.
- Proteger rutas con el middleware `module.active:{MODULE_CODE}`.
- La desactivación de un módulo nunca destruye datos existentes; simplemente suspende el acceso al endpoint retornando HTTP 403 con código de error `MODULE_NOT_ACTIVE`.

