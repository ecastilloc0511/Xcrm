<?php

namespace Database\Seeders;

use App\Core\Models\Permission;
use Illuminate\Database\Seeder;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            // Core & Tenant Administration
            ['code' => 'tenant.settings.view', 'name' => 'Ver configuración de empresa', 'module' => 'CORE'],
            ['code' => 'tenant.settings.update', 'name' => 'Editar configuración de empresa', 'module' => 'CORE'],
            ['code' => 'branches.view', 'name' => 'Ver sucursales', 'module' => 'CORE'],
            ['code' => 'branches.manage', 'name' => 'Crear y editar sucursales', 'module' => 'CORE'],
            ['code' => 'users.view', 'name' => 'Ver usuarios de la empresa', 'module' => 'CORE'],
            ['code' => 'users.invite', 'name' => 'Invitar y crear usuarios', 'module' => 'CORE'],
            ['code' => 'users.manage', 'name' => 'Modificar roles y accesos de usuarios', 'module' => 'CORE'],
            ['code' => 'roles.manage', 'name' => 'Administrar roles y permisos', 'module' => 'CORE'],
            ['code' => 'audit.view', 'name' => 'Ver bitácora de auditoría', 'module' => 'CORE'],

            // CRM - Clientes y Contactos
            ['code' => 'crm.clients.view', 'name' => 'Ver clientes', 'module' => 'CRM_CLIENTS'],
            ['code' => 'crm.clients.create', 'name' => 'Crear clientes', 'module' => 'CRM_CLIENTS'],
            ['code' => 'crm.clients.update', 'name' => 'Editar clientes', 'module' => 'CRM_CLIENTS'],
            ['code' => 'crm.clients.delete', 'name' => 'Eliminar clientes', 'module' => 'CRM_CLIENTS'],
            ['code' => 'crm.clients.export', 'name' => 'Exportar cartera de clientes', 'module' => 'CRM_CLIENTS'],

            // CRM - Prospectos (Leads)
            ['code' => 'crm.leads.view', 'name' => 'Ver prospectos', 'module' => 'CRM_LEADS'],
            ['code' => 'crm.leads.create', 'name' => 'Crear prospectos', 'module' => 'CRM_LEADS'],
            ['code' => 'crm.leads.update', 'name' => 'Editar prospectos', 'module' => 'CRM_LEADS'],
            ['code' => 'crm.leads.convert', 'name' => 'Convertir prospecto a cliente/oportunidad', 'module' => 'CRM_LEADS'],

            // CRM - Pipelines y Oportunidades
            ['code' => 'crm.pipelines.manage', 'name' => 'Administrar embudos y etapas', 'module' => 'CRM_PIPELINES'],
            ['code' => 'crm.opportunities.view', 'name' => 'Ver oportunidades de venta', 'module' => 'CRM_OPPORTUNITIES'],
            ['code' => 'crm.opportunities.manage', 'name' => 'Crear y gestionar oportunidades', 'module' => 'CRM_OPPORTUNITIES'],

            // CRM - Cotizaciones y Actividades
            ['code' => 'crm.quotes.view', 'name' => 'Ver cotizaciones', 'module' => 'CRM_QUOTES'],
            ['code' => 'crm.quotes.create', 'name' => 'Crear cotizaciones', 'module' => 'CRM_QUOTES'],
            ['code' => 'crm.activities.manage', 'name' => 'Gestionar tareas y llamadas', 'module' => 'CRM_ACTIVITIES'],

            // Fiscal - SAT FEL
            ['code' => 'fiscal.fel.view', 'name' => 'Ver facturas SAT', 'module' => 'FEL_GT'],
            ['code' => 'fiscal.fel.emit', 'name' => 'Emitir y certificar facturas SAT', 'module' => 'FEL_GT'],

            // Inventario & Catálogo de Productos
            ['code' => 'inventory.products.view', 'name' => 'Ver catálogo de productos e inventario', 'module' => 'INVENTORY'],
            ['code' => 'inventory.products.manage', 'name' => 'Crear y editar productos', 'module' => 'INVENTORY'],
            ['code' => 'inventory.stock.adjust', 'name' => 'Ajustar existencias y movimientos de stock', 'module' => 'INVENTORY'],
        ];

        foreach ($permissions as $perm) {
            Permission::updateOrCreate(['code' => $perm['code']], $perm);
        }
    }
}

