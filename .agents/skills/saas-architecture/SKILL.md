---
name: saas-architecture
description: Directrices de arquitectura multiempresa, separación de dominios y diseño modular para XPERTS CRM.
---

# SaaS Architecture Skill

Esta skill define los principios arquitectónicos del Core SaaS de XPERTS CRM.

## Principios Clave
1. **Monolito Modular**: El sistema está compuesto por el Core SaaS (`backend/app/Core`) y Módulos de Negocio (`backend/app/Modules/{Module}`).
2. **Contexto de Inquilino (`TenantContext`)**: Todo request autenticado debe resolver e inicializar el inquilino activo.
3. **Desacoplamiento**: Los módulos no acceden directamente a las tablas internas de otros módulos sin interfaces o eventos de dominio.
4. **Thin Controllers**: Los controladores se limitan a recibir peticiones validadas (`FormRequest`), delegar en servicios o modelos y responder con recursos (`JsonResource`).

