<?php

namespace Database\Seeders;

use App\Core\Models\Permission;
use App\Core\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Rol: Administrador Empresarial (Tenant Admin)
        $adminRole = Role::updateOrCreate(
            ['slug' => 'admin', 'tenant_id' => null],
            [
                'name' => 'Administrador de Empresa',
                'description' => 'Acceso total a la administración de la empresa y módulos contratados.',
                'is_system' => true,
            ]
        );
        $allPermissions = Permission::all();
        $adminRole->permissions()->sync($allPermissions->pluck('id'));

        // 2. Rol: Administrador de Sucursal (Branch Manager)
        $branchRole = Role::updateOrCreate(
            ['slug' => 'branch-manager', 'tenant_id' => null],
            [
                'name' => 'Gerente de Sucursal',
                'description' => 'Administración operativa de sucursal y equipo de ventas.',
                'is_system' => true,
            ]
        );
        $branchPermissions = Permission::whereIn('code', [
            'branches.view',
            'users.view',
            'crm.clients.view',
            'crm.clients.create',
            'crm.clients.update',
            'crm.leads.view',
            'crm.leads.create',
            'crm.leads.update',
            'crm.leads.convert',
            'crm.opportunities.view',
            'crm.opportunities.manage',
            'crm.quotes.view',
            'crm.quotes.create',
            'crm.activities.manage',
            'crm.pipelines.view',
            'crm.quotes.update',
            'crm.quotes.manage',
            'reports.view',
        ])->get();
        $branchRole->permissions()->sync($branchPermissions->pluck('id'));

        // 3. Rol: Vendedor / Operador (Sales Agent)
        $salesRole = Role::updateOrCreate(
            ['slug' => 'sales-agent', 'tenant_id' => null],
            [
                'name' => 'Vendedor',
                'description' => 'Gestión de prospectos, clientes, oportunidades y cotizaciones.',
                'is_system' => true,
            ]
        );
        $salesPermissions = Permission::whereIn('code', [
            'branches.view',
            'crm.clients.view',
            'crm.clients.create',
            'crm.clients.update',
            'crm.leads.view',
            'crm.leads.create',
            'crm.leads.update',
            'crm.leads.convert',
            'crm.opportunities.view',
            'crm.opportunities.manage',
            'crm.quotes.view',
            'crm.quotes.create',
            'crm.activities.manage',
            'crm.pipelines.view',
            'crm.quotes.update',
            'crm.quotes.manage',
            'reports.view',
        ])->get();
        $salesRole->permissions()->sync($salesPermissions->pluck('id'));

        // 4. Rol: Usuario de Consulta (Viewer)
        $viewerRole = Role::updateOrCreate(
            ['slug' => 'viewer', 'tenant_id' => null],
            [
                'name' => 'Consulta / Auditor',
                'description' => 'Acceso en modo solo lectura para supervisión y reportes.',
                'is_system' => true,
            ]
        );
        $viewerPermissions = Permission::whereIn('code', [
            'branches.view',
            'users.view',
            'crm.clients.view',
            'crm.leads.view',
            'crm.opportunities.view',
            'crm.quotes.view',
        ])->get();
        $viewerRole->permissions()->sync($viewerPermissions->pluck('id'));
    }
}
