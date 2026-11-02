# Estrategia de Pruebas de Calidad (QA) — XPERTS CRM

## 1. Pirámide de Pruebas

1. **Pruebas Unitarias (Pest / PHPUnit & Vitest/Jasmine)**:
   - Servicios de dominio, cálculos financieros, reglas de licenciamiento y Form Requests.
2. **Pruebas de Integración Multi-Tenant (CRÍTICAS)**:
   - Cada endpoint API debe probarse con dos inquilinos creados simultáneamente:
     - Tenant Alpha (`tenant_id = A`)
     - Tenant Beta (`tenant_id = B`)
   - **Pruebas Negativas Obligatorias**:
     - Tenant B intenta acceder a un registro de Tenant A vía GET `/api/v1/customers/{id_A}` -> Debe recibir `404 Not Found`.
     - Tenant B intenta modificar un registro de Tenant A vía PUT `/api/v1/customers/{id_A}` -> Debe recibir `404 Not Found`.
     - Consulta a listado `/api/v1/customers` por Tenant B -> No debe contener ningún registro de Tenant A.
3. **Pruebas End-to-End (Playwright)**:
   - Flujos críticos: Login multiempresa, creación de lead, conversión a oportunidad, emisión de cotización en PDF.

---

## 2. Ejecución y Puertas de Calidad en CI/CD

```bash
# Backend Quality Check:
composer test                 # Ejecución de Pest/PHPUnit
./vendor/bin/pint --test      # Verificación de estilo PSR-12 / Laravel
./vendor/bin/phpstan analyse  # Análisis estático en Nivel 8+

# Frontend Quality Check:
ng lint                       # ESLint
ng test --watch=false         # Pruebas unitarias de componentes
npx playwright test           # Pruebas E2E
```

