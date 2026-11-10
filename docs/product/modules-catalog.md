# Catálogo de Módulos — XPERTS CRM

## Módulos del Núcleo (Core & CRM Base)

| Código | Nombre | Dependencias | Plan Mínimo | Estado |
| :--- | :--- | :--- | :---: | :---: |
| **`CORE`** | Núcleo SaaS (Tenants, Usuarios, Roles, Sucursales, Auditoría) | Ninguna | Base | **Producción / Completado** |
| **`CRM_CLIENTS`** | Clientes, Contactos y Organizaciones | `CORE` | Starter | **Producción / Completado** |
| **`CRM_LEADS`** | Prospectos y Calificación Comercial BANT | `CORE`, `CRM_CLIENTS` | Starter | **Producción / Completado** |
| **`CRM_PIPELINES`**| Embudos de Venta y Etapas Configurables | `CORE` | Starter | **Producción / Completado** |
| **`CRM_OPPORTUNITIES`**| Oportunidades Comerciales (Deals) | `CRM_PIPELINES`, `CRM_CLIENTS` | Starter | **Producción / Completado** |
| **`CRM_ACTIVITIES`** | Tareas, Llamadas, Reuniones y Seguimientos | `CORE`, `CRM_CLIENTS` | Starter | **Producción / Completado** |
| **`CRM_QUOTES`** | Cotizaciones y Emisión de Propuestas en Quetzales | `CRM_OPPORTUNITIES`, `CRM_CLIENTS` | Pro | **Producción / Completado** |

---

## Módulos Empresariales y Especializados (Fases 5 a 8)

| Código | Nombre | Categoría | Plan Mínimo | Dependencias | Estado |
| :--- | :--- | :--- | :---: | :--- | :---: |
| **`INVENTORY`** | Inventario Multialmacén, Existencias por Sucursal y Kardex | Operaciones | Pro | `CORE` | **Producción / Completado** |
| **`FEL_GT`** | Facturación Electrónica SAT Guatemala (XML GTDocumento v0.2.0) | Fiscal | Pro | `CORE` | **Producción / Completado** |
| **`WHATSAPP`** | WhatsApp Cloud API, Bandeja Omnicanal y Plantillas HSM | Comunicaciones | Pro | `CORE`, `CRM_CLIENTS` | **Producción / Completado** |
| **`AI_AGENT`** | Agente Comercial Autónomo, Calificación BANT y Cuotas | Inteligencia Artificial | Enterprise | `CORE` | **Producción / Completado** |
| **`POS`** | Punto de Venta Táctil, Arqueo de Caja Chica y Descuento Stock | Operaciones | Pro | `CORE`, `INVENTORY` | **Producción / Completado** |
| **`APPOINTMENTS`** | Agenda, Citas Especializadas, Detección de Solapamiento y Turnos | Operaciones | Pro | `CORE`, `CRM_CLIENTS` | **Producción / Completado** |
| **`RESTAURANT`** | Salón, Plano de Mesas, Comandas KDS y Cobro con Propina | Hospitalidad | Enterprise | `CORE`, `INVENTORY` | **Producción / Completado** |
| **`WORKSHOP`** | Taller Mecánico, Reparaciones, Activos del Cliente y OTs | Operaciones | Enterprise | `CORE`, `CRM_CLIENTS`, `INVENTORY` | **Producción / Completado** |
| **`CLINIC`** | Clínicas, Expediente Electrónico, Signos Vitales y Recetas Digitales | Salud | Enterprise | `CORE`, `CRM_CLIENTS`, `APPOINTMENTS` | **Producción / Completado** |
| **`PURCHASES`** | Compras, Proveedores, Órdenes de Compra y Recepción en Kardex | Operaciones | Pro | `CORE`, `INVENTORY` | **Producción / Completado** |
| **`FINANCE`** | Finanzas, Cuentas Bancarias, Cuentas por Cobrar (CxC), Cuentas por Pagar (CxP) y Flujo de Caja | Finanzas | Pro | `CORE` | **Producción / Completado** |
| **`HUMAN_RESOURCES`** | Recursos Humanos, Empleados, Asistencia y Planilla/Nómina con IGSS e ISR Guatemala | Talento Humano | Pro | `CORE` | **Producción / Completado** |
