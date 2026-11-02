# Catálogo de Módulos — XPERTS CRM

## Módulos del Núcleo (Core & CRM Base)

| Código | Nombre | Dependencias | Plan Mínimo | Estado |
| :--- | :--- | :--- | :---: | :---: |
| **`CORE`** | Núcleo SaaS (Tenants, Usuarios, Roles, Sucursales, Auditoría) | Ninguna | Base | Planificado (Fase 1) |
| **`CRM_CLIENTS`** | Clientes, Contactos y Organizaciones | `CORE` | Starter | Planificado (Fase 4) |
| **`CRM_LEADS`** | Prospectos y Calificación Comercial | `CORE`, `CRM_CLIENTS` | Starter | Planificado (Fase 4) |
| **`CRM_PIPELINES`**| Embudos de Venta y Etapas Configurables | `CORE` | Starter | Planificado (Fase 4) |
| **`CRM_OPPORTUNITIES`**| Oportunidades Comerciales | `CRM_PIPELINES`, `CRM_CLIENTS` | Starter | Planificado (Fase 4) |
| **`CRM_ACTIVITIES`** | Tareas, Llamadas, Reuniones y Seguimientos | `CORE`, `CRM_CLIENTS` | Starter | Planificado (Fase 4) |
| **`CRM_QUOTES`** | Cotizaciones y Emisión de Propuestas | `CRM_OPPORTUNITIES` | Pro | Planificado (Fase 4) |

---

## Módulos Empresariales y Especializados (Fases Posteriores)

| Código | Nombre | Categoría | Plan Mínimo |
| :--- | :--- | :--- | :---: |
| **`INVENTORY`** | Control de Stock y Almacenes | Operaciones | Pro |
| **`POS`** | Punto de Venta | Ventas | Pro |
| **`PURCHASES`** | Compras y Proveedores | Operaciones | Enterprise |
| **`FINANCE`** | Finanzas, Cuentas por Cobrar / Pagar | Administración | Enterprise |
| **`FEL_GT`** | Facturación Electrónica en Línea (SAT Guatemala) | Fiscal | Pro |
| **`WHATSAPP`** | Integración y Notificaciones vía WhatsApp API | Comunicaciones | Pro |
| **`AI_AGENT`** | Asistente de IA para Ventas y Resúmenes | Inteligencia Artificial| Enterprise |

