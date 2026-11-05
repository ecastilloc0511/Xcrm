<?php

namespace Database\Seeders;

use App\Core\Models\Plan;
use Illuminate\Database\Seeder;

class PlanSeeder extends Seeder
{
    public function run(): void
    {
        $plans = [
            [
                'id' => 'starter',
                'name' => 'Starter Comercial',
                'description' => 'Ideal para profesionales independientes y microempresas que inician su gestión digital.',
                'price_monthly' => 299.0000, // Q299 / mes
                'price_annual' => 2990.0000,  // 2 meses gratis al pagar anual
                'currency' => 'GTQ',
                'max_users' => 3,
                'max_branches' => 1,
                'max_customers' => 250,
                'max_storage_mb' => 1024,
                'included_modules' => ['CORE', 'CRM_CLIENTS', 'CRM_LEADS', 'CRM_ACTIVITIES'],
                'is_active' => true,
                'is_popular' => false,
                'sort_order' => 1,
            ],
            [
                'id' => 'pro',
                'name' => 'Profesional Pyme',
                'description' => 'Para equipos comerciales en crecimiento que requieren control de embudos, oportunidades y cotizaciones.',
                'price_monthly' => 699.0000, // Q699 / mes
                'price_annual' => 6990.0000,
                'currency' => 'GTQ',
                'max_users' => 10,
                'max_branches' => 3,
                'max_customers' => 2500,
                'max_storage_mb' => 5120,
                'included_modules' => ['CORE', 'CRM_CLIENTS', 'CRM_LEADS', 'CRM_PIPELINES', 'CRM_OPPORTUNITIES', 'CRM_ACTIVITIES', 'CRM_QUOTES'],
                'is_active' => true,
                'is_popular' => true,
                'sort_order' => 2,
            ],
            [
                'id' => 'enterprise',
                'name' => 'Enterprise Corporativo',
                'description' => 'Para grandes empresas con múltiples sucursales, facturación fiscal FEL ilimitada y soporte prioritario.',
                'price_monthly' => 1499.0000, // Q1499 / mes
                'price_annual' => 14990.0000,
                'currency' => 'GTQ',
                'max_users' => -1, // Ilimitado
                'max_branches' => 10,
                'max_customers' => -1, // Ilimitado
                'max_storage_mb' => 20480,
                'included_modules' => ['CORE', 'CRM_CLIENTS', 'CRM_LEADS', 'CRM_PIPELINES', 'CRM_OPPORTUNITIES', 'CRM_ACTIVITIES', 'CRM_QUOTES', 'FEL_GT', 'WHATSAPP'],
                'is_active' => true,
                'is_popular' => false,
                'sort_order' => 3,
            ],
        ];

        foreach ($plans as $planData) {
            Plan::updateOrCreate(['id' => $planData['id']], $planData);
        }
    }
}

