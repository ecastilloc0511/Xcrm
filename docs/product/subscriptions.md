# Modelo de Suscripciones y Límites — XPERTS CRM

## 1. Planes Comerciales Base

| Característica | **Starter** | **Professional** | **Enterprise** |
| :--- | :---: | :---: | :---: |
| **Usuarios Incluidos** | 3 usuarios | 10 usuarios | Ilimitados (por paquetes) |
| **Sucursales** | 1 | Hasta 3 | Ilimitadas |
| **Contactos / Clientes** | Hasta 1,000 | Hasta 10,000 | Ilimitados |
| **Almacenamiento S3** | 2 GB | 15 GB | 100 GB+ |
| **Módulos Incluidos** | Core + Clientes + Leads + Pipelines | Starter + Cotizaciones + FEL_GT + WhatsApp | Todos los módulos + Soporte dedicado |
| **Facturación** | Mensual / Anual (-15%) | Mensual / Anual (-15%) | Anual / Personalizado |

---

## 2. Ciclo de Vida de la Suscripción

```mermaid
stateDiagram-v2
    [*] --> Trial: Registro nuevo tenant (14 días)
    Trial --> Active: Pago de suscripción completado
    Trial --> Expired: Fin del trial sin pago
    Active --> Active: Renovación exitosa
    Active --> PastDue: Fallo en intento de cobro
    PastDue --> Active: Pago regularizado
    PastDue --> Suspended: 7 días de gracia vencidos
    Suspended --> Active: Reactivación por pago
    Suspended --> Cancelled: Cancelación definitiva por cliente
    Cancelled --> [*]
```

### Reglas de Estado:
- **`PastDue` (Período de Gracia)**: La empresa mantiene acceso de lectura/escritura normal mientras se reintenta el cobro automático.
- **`Suspended`**: Acceso bloqueado a operaciones de escritura. Se permite exportación de datos durante 30 días antes del congelamiento definitivo.

