<?php

namespace Database\Seeders;

use App\Core\Models\Module;
use Illuminate\Database\Seeder;

class ModuleCatalogSeeder extends Seeder
{
    public function run(): void
    {
        $modules = [
            [
                'code' => 'CORE',
                'name' => 'Núcleo SaaS Multiempresa',
                'description' => 'Administración base de empresas, usuarios, sucursales, roles y auditoría.',
                'category' => 'core',
                'tier_minimum' => 'starter',
                'is_core' => true,
                'dependencies' => [],
                'permissions' => ['tenant.settings.view', 'branches.view', 'users.view', 'audit.view'],
            ],
            [
                'code' => 'CRM_CLIENTS',
                'name' => 'Gestión de Clientes y Contactos',
                'description' => 'Administración integral de cartera de clientes, empresas y contactos asociados.',
                'category' => 'crm',
                'tier_minimum' => 'starter',
                'is_core' => false,
                'dependencies' => ['CORE'],
                'permissions' => ['crm.clients.view', 'crm.clients.create', 'crm.clients.update', 'crm.clients.delete'],
            ],
            [
                'code' => 'CRM_LEADS',
                'name' => 'Prospectos Comerciales (Leads)',
                'description' => 'Captura, calificación y conversión de prospectos en clientes y oportunidades.',
                'category' => 'crm',
                'tier_minimum' => 'starter',
                'is_core' => false,
                'dependencies' => ['CORE', 'CRM_CLIENTS'],
                'permissions' => ['crm.leads.view', 'crm.leads.create', 'crm.leads.update', 'crm.leads.convert'],
            ],
            [
                'code' => 'CRM_PIPELINES',
                'name' => 'Embudos de Venta y Etapas',
                'description' => 'Configuración de embudos comerciales personalizados con etapas y métricas de conversión.',
                'category' => 'crm',
                'tier_minimum' => 'starter',
                'is_core' => false,
                'dependencies' => ['CORE'],
                'permissions' => ['crm.pipelines.manage'],
            ],
            [
                'code' => 'CRM_OPPORTUNITIES',
                'name' => 'Oportunidades de Venta (Deals)',
                'description' => 'Gestión visual y seguimiento de tratos comerciales con pronóstico de ingresos.',
                'category' => 'crm',
                'tier_minimum' => 'starter',
                'is_core' => false,
                'dependencies' => ['CRM_PIPELINES', 'CRM_CLIENTS'],
                'permissions' => ['crm.opportunities.view', 'crm.opportunities.manage'],
            ],
            [
                'code' => 'CRM_ACTIVITIES',
                'name' => 'Tareas y Actividades',
                'description' => 'Calendario y control de llamadas, reuniones y seguimientos de clientes.',
                'category' => 'crm',
                'tier_minimum' => 'starter',
                'is_core' => false,
                'dependencies' => ['CORE', 'CRM_CLIENTS'],
                'permissions' => ['crm.activities.manage'],
            ],
            [
                'code' => 'CRM_QUOTES',
                'name' => 'Cotizaciones y Propuestas',
                'description' => 'Emisión de cotizaciones con cálculo de impuestos en Quetzales y generación de PDF.',
                'category' => 'crm',
                'tier_minimum' => 'pro',
                'is_core' => false,
                'dependencies' => ['CRM_OPPORTUNITIES', 'CRM_CLIENTS'],
                'permissions' => ['crm.quotes.view', 'crm.quotes.create'],
            ],
            [
                'code' => 'FEL_GT',
                'name' => 'Facturación Electrónica SAT Guatemala',
                'description' => 'Emisión y certificación de Documentos Tributarios Electrónicos (DTE) con FEL.',
                'category' => 'fiscal',
                'tier_minimum' => 'pro',
                'is_core' => false,
                'dependencies' => ['CORE'],
                'permissions' => ['fiscal.fel.emit', 'fiscal.fel.view'],
            ],
            [
                'code' => 'INVENTORY',
                'name' => 'Control de Inventario y Catálogo',
                'description' => 'Catálogo de productos, existencias multialmacén por sucursal, alertas de stock mínimo y kardex.',
                'category' => 'inventory',
                'tier_minimum' => 'pro',
                'is_core' => false,
                'dependencies' => ['CORE'],
                'permissions' => ['inventory.products.view', 'inventory.products.manage', 'inventory.stock.adjust'],
            ],
            [
                'code' => 'WHATSAPP',
                'name' => 'Integración WhatsApp Business API',
                'description' => 'Envío de notificaciones y seguimiento de prospectos directamente en WhatsApp.',
                'category' => 'comms',
                'tier_minimum' => 'pro',
                'is_core' => false,
                'dependencies' => ['CORE', 'CRM_CLIENTS'],
                'permissions' => ['whatsapp.messages.send'],
            ],
            [
                'code' => 'AI_AGENT',
                'name' => 'Agente Comercial con Inteligencia Artificial',
                'description' => 'Asistente autónomo para redacción de correos, resúmenes y calificación de leads.',
                'category' => 'ai',
                'tier_minimum' => 'enterprise',
                'is_core' => false,
                'dependencies' => ['CORE'],
                'permissions' => ['ai.agent.use'],
            ],
            [
                'code' => 'POS',
                'name' => 'Punto de Venta y Control de Caja',
                'description' => 'Terminal de punto de venta táctil, turnos de arqueo de caja y facturación rápida en mostrador.',
                'category' => 'pos',
                'tier_minimum' => 'pro',
                'is_core' => false,
                'dependencies' => ['CORE', 'INVENTORY'],
                'permissions' => ['pos.terminal.use', 'pos.shifts.manage'],
            ],
            [
                'code' => 'APPOINTMENTS',
                'name' => 'Agenda, Citas y Turnos Especializados',
                'description' => 'Control de reservas para barberías, clínicas y servicios con recordatorios por WhatsApp.',
                'category' => 'operations',
                'tier_minimum' => 'pro',
                'is_core' => false,
                'dependencies' => ['CORE', 'CRM_CLIENTS'],
                'permissions' => ['appointments.view', 'appointments.manage'],
            ],
            [
                'code' => 'RESTAURANT',
                'name' => 'Restaurantes, Mesas y Comandas',
                'description' => 'Control de salones, comanderas de cocina/bar, cuentas abiertas y liquidación con propina.',
                'category' => 'hospitality',
                'tier_minimum' => 'enterprise',
                'is_core' => false,
                'dependencies' => ['CORE', 'INVENTORY'],
                'permissions' => ['restaurant.tables.manage', 'restaurant.orders.manage'],
            ],
            [
                'code' => 'WORKSHOP',
                'name' => 'Taller Mecánico y Órdenes de Servicio',
                'description' => 'Recepción de vehículos/equipos, diagnóstico técnico, presupuesto de mano de obra y repuestos.',
                'category' => 'operations',
                'tier_minimum' => 'enterprise',
                'is_core' => false,
                'dependencies' => ['CORE', 'CRM_CLIENTS', 'INVENTORY'],
                'permissions' => ['workshop.orders.view', 'workshop.orders.manage', 'workshop.assets.manage'],
            ],
            [
                'code' => 'CLINIC',
                'name' => 'Clínicas, Expedientes Médicos y Recetas Digitales',
                'description' => 'Gestión integral de expedientes clínicos, consultas médicas, signos vitales y prescripciones digitales.',
                'category' => 'health',
                'tier_minimum' => 'enterprise',
                'is_core' => false,
                'dependencies' => ['CORE', 'CRM_CLIENTS', 'APPOINTMENTS'],
                'permissions' => ['clinic.records.view', 'clinic.records.manage', 'clinic.consultations.manage'],
            ],
        ];

        foreach ($modules as $mod) {
            Module::updateOrCreate(['code' => $mod['code']], $mod);
        }
    }
}

