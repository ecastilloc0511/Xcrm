<?php

namespace Database\Seeders;

use App\Core\Models\Branch;
use App\Core\Models\Role;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Semillado de permisos, roles y catálogo de módulos
        $this->call([
            PermissionSeeder::class,
            RoleSeeder::class,
            ModuleCatalogSeeder::class,
        ]);

        // 2. Crear Tenant Demo inicial
        $tenant = Tenant::updateOrCreate(
            ['slug' => 'demo'],
            [
                'commercial_name' => 'XPERTS CRM Demo',
                'legal_name' => 'XPERTS Developers Guatemala S.A.',
                'tax_id' => '10293847-5',
                'status' => 'active',
                'currency' => 'GTQ',
                'timezone' => 'America/Guatemala',
                'settings' => [
                    'theme' => 'corporate',
                    'allow_cross_branch_view' => false,
                ],
                'trial_ends_at' => now()->addMonths(6),
            ]
        );

        // 3. Crear Sucursal Central
        $branch = Branch::updateOrCreate(
            ['tenant_id' => $tenant->id, 'code' => 'SUC-01'],
            [
                'name' => 'Oficina Central Zona 10',
                'address' => 'Diagonal 6 10-01 Zona 10, Ciudad de Guatemala',
                'phone' => '+502 2200-1100',
                'is_main' => true,
                'status' => 'active',
            ]
        );

        // 4. Crear Usuario Administrador de Prueba
        $adminUser = User::updateOrCreate(
            ['email' => 'admin@xpertscrm.com'],
            [
                'name' => 'Administrador XPERTS',
                'password' => Hash::make('Password123!'),
                'email_verified_at' => now(),
            ]
        );

        // 5. Vincular Usuario al Tenant con Rol Admin
        $membership = TenantUser::updateOrCreate(
            ['tenant_id' => $tenant->id, 'user_id' => $adminUser->id],
            [
                'branch_id' => $branch->id,
                'status' => 'active',
            ]
        );

        $adminRole = Role::where('slug', 'admin')->whereNull('tenant_id')->first();
        if ($adminRole) {
            $membership->roles()->syncWithoutDetaching([$adminRole->id]);
        }

        // 6. Activar Módulos del Starter Plan para el Tenant Demo
        $moduleManager = new \App\Core\Services\ModuleManager();
        $starterModules = ['CRM_CLIENTS', 'CRM_LEADS', 'CRM_PIPELINES', 'CRM_OPPORTUNITIES', 'CRM_ACTIVITIES'];
        foreach ($starterModules as $modCode) {
            $moduleManager->activateModule($tenant, $modCode);
        }

        // 7. Crear Embudo de Ventas por Defecto para el Tenant Demo
        $pipeline = \App\Modules\Crm\Models\Pipeline::updateOrCreate(
            ['tenant_id' => $tenant->id, 'code' => 'PIPE-GEN'],
            [
                'name' => 'Embudo General de Ventas',
                'is_default' => true,
                'status' => 'active',
            ]
        );

        $stages = [
            ['name' => 'Prospección', 'order' => 1, 'probability' => 10, 'color' => '#3b82f6', 'is_won' => false, 'is_lost' => false],
            ['name' => 'Contacto & Calificación', 'order' => 2, 'probability' => 25, 'color' => '#6366f1', 'is_won' => false, 'is_lost' => false],
            ['name' => 'Propuesta Comercial', 'order' => 3, 'probability' => 50, 'color' => '#8b5cf6', 'is_won' => false, 'is_lost' => false],
            ['name' => 'Negociación', 'order' => 4, 'probability' => 75, 'color' => '#f59e0b', 'is_won' => false, 'is_lost' => false],
            ['name' => 'Cierre Ganado', 'order' => 5, 'probability' => 100, 'color' => '#10b981', 'is_won' => true, 'is_lost' => false],
            ['name' => 'Cierre Perdido', 'order' => 6, 'probability' => 0, 'color' => '#ef4444', 'is_won' => false, 'is_lost' => true],
        ];

        foreach ($stages as $stageData) {
            \App\Modules\Crm\Models\PipelineStage::updateOrCreate(
                ['tenant_id' => $tenant->id, 'pipeline_id' => $pipeline->id, 'name' => $stageData['name']],
                $stageData
            );
        }
    }
}
