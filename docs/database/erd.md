# Modelo Entidad-Relación — XPERTS CRM

## 1. Diagrama Entidad-Relación Conceptual (Fases 1 y 2)

```mermaid
erDiagram
    TENANTS ||--o{ TENANT_SETTINGS : has
    TENANTS ||--o{ BRANCHES : operates
    TENANTS ||--o{ TENANT_USERS : employs
    TENANTS ||--o{ TENANT_MODULES : subscribes
    TENANTS ||--o{ SUBSCRIPTIONS : billed_under
    TENANTS ||--o{ CUSTOMERS : owns
    TENANTS ||--o{ LEADS : captures
    TENANTS ||--o{ PIPELINES : manages

    USERS ||--o{ TENANT_USERS : belongs_to
    ROLES ||--o{ ROLE_PERMISSIONS : defines
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : granted_in
    TENANT_USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : given_to

    MODULES ||--o{ MODULE_DEPENDENCIES : requires
    MODULES ||--o{ TENANT_MODULES : activated_in
    PLANS ||--o{ PLAN_MODULES : includes
    PLANS ||--o{ SUBSCRIPTIONS : tier_for

    CUSTOMERS ||--o{ CONTACTS : contains
    CUSTOMERS ||--o{ OPPORTUNITIES : generates
    PIPELINES ||--o{ PIPELINE_STAGES : contains
    PIPELINE_STAGES ||--o{ OPPORTUNITIES : categorizes
    OPPORTUNITIES ||--o{ QUOTES : quoted_in
    QUOTES ||--o{ QUOTE_ITEMS : details

    TENANTS {
        uuid id PK
        string slug UK
        string commercial_name
        string legal_name
        string tax_id
        string status
        string currency
        string timezone
        timestamp created_at
    }

    USERS {
        uuid id PK
        string name
        string email UK
        string password
        string phone
        string status
        timestamp email_verified_at
    }

    TENANT_USERS {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        uuid branch_id FK
        string status
    }

    CUSTOMERS {
        uuid id PK
        uuid tenant_id FK
        string code
        string name
        string tax_number
        string email
        string phone
        string status
    }

    OPPORTUNITIES {
        uuid id PK
        uuid tenant_id FK
        uuid customer_id FK
        uuid pipeline_stage_id FK
        uuid assigned_user_id FK
        string title
        decimal expected_amount
        string currency
        date estimated_close_date
        string status
    }
```

