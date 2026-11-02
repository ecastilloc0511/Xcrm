# Visión General de la Arquitectura — XPERTS CRM

## 1. Patrón Arquitectónico: Monolito Modular

XPERTS CRM adopta una arquitectura de **Monolito Modular** (Modular Monolith) sobre Laravel 13 en el backend y una aplicación basada en características (Feature-based) sobre Angular 22 en el frontend.

### Justificación
- **Evitar microservicios prematuros**: Minimiza la sobrecarga de red, serialización, consistencia eventual y orquestación compleja durante el crecimiento temprano del producto.
- **Límites de Dominio Estrictos**: Cada módulo cuenta con su propio ciclo de vida, persistencia modular y contratos públicos de comunicación.
- **Preparado para Escalar**: Si un módulo específico requiere escalar independientemente en el futuro (ej. Facturación FEL o Agente de IA), la separación modular permite extraerlo como servicio autónomo sin reescribir la lógica de dominio.

---

## 2. Diagrama de Componentes de Alto Nivel

```mermaid
graph TD
    Client[Angular 22 SPA Client]
    
    subgraph Edge Layer
        Gateway[Nginx / Reverse Proxy / SSL]
        RateLimiter[Rate Limiter & IP Throttling]
    end
    
    subgraph Laravel Application
        TenantResolver[Tenant Resolution Middleware]
        AuthSanctum[Sanctum Auth & RBAC Guard]
        LicenseGuard[Module License & Tier Guard]
        
        subgraph Core SaaS Domain
            TenantMgmt[Tenants & Branches Service]
            UserMgmt[Users & Permissions Service]
            SubMgmt[Subscriptions & Plans Service]
            ModuleCat[Module Registry & Licensing]
        end
        
        subgraph Modular CRM Engines
            CRMClients[Módulo: Clientes y Contactos]
            CRMSales[Módulo: Leads, Oportunidades y Pipelines]
            CRMQuotes[Módulo: Cotizaciones y Actividades]
            FutureModules[Módulos Futuros: FEL, Inventario, POS]
        end
        
        subgraph Event & Async Bus
            EventDispatcher[Domain Event Bus]
            QueueWorkers[Laravel Queues / Redis Workers]
        end
    end
    
    subgraph Data & Storage Layer
        MySQL[(MySQL 8.4 Multi-Tenant DB)]
        RedisCache[(Redis Cache & Session Store)]
        Storage[(S3 / MinIO Tenant-Isolated Storage)]
    end
    
    Client --> Gateway
    Gateway --> RateLimiter
    RateLimiter --> TenantResolver
    TenantResolver --> AuthSanctum
    AuthSanctum --> LicenseGuard
    
    LicenseGuard --> TenantMgmt
    LicenseGuard --> UserMgmt
    LicenseGuard --> SubMgmt
    LicenseGuard --> ModuleCat
    LicenseGuard --> CRMClients
    LicenseGuard --> CRMSales
    LicenseGuard --> CRMQuotes
    LicenseGuard --> FutureModules
    
    CRMSales -.->|Dispara Eventos| EventDispatcher
    EventDispatcher --> QueueWorkers
    
    TenantMgmt & CRMClients & CRMSales & CRMQuotes --> MySQL
    TenantResolver & LicenseGuard --> RedisCache
    CRMQuotes & TenantMgmt --> Storage
```

---

## 3. Capas de la Aplicación

1. **Domain Layer (Dominio)**: Entidades, Value Objects, eventos de dominio y contratos/interfaces.
2. **Application Layer (Aplicación)**: Casos de uso, servicios de aplicación, DTOs y manejadores de comandos/consultas.
3. **Infrastructure Layer (Infraestructura)**: Modelos Eloquent, repositorios, adaptadores externos y drivers de almacenamiento.
4. **Presentation Layer (Presentación / API)**: Controladores API REST v1, Form Requests de validación y API Resources serializadores.

