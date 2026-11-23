<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Module;
use App\Core\Models\Plan;
use App\Core\Models\Tenant;
use App\Core\Models\TenantModule;
use App\Core\Models\TenantUser;
use App\Models\User;
use App\Modules\Crm\Models\Opportunity;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ExecutiveDashboardTest extends TestCase
{
    use RefreshDatabase;

    protected Tenant $tenant;
    protected Branch $branch;
    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();

        (new ModuleCatalogSeeder())->run();
        (new PlanSeeder())->run();

        $this->tenant = Tenant::create([
            'commercial_name' => 'Corporación Nova S.A.',
            'legal_name' => 'Corporación Nova de Guatemala S.A.',
            'tax_id' => '1234567-8',
            'email' => 'gerencia@nova.gt',
            'currency' => 'GTQ',
            'slug' => 'nova-corp',
            'status' => 'active',
            'is_active' => true,
        ]);

        $this->branch = Branch::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Sede Zona 10',
            'code' => 'ZONA-10',
            'is_main' => true,
            'status' => 'active',
        ]);

        $this->user = User::factory()->create([
            'name' => 'Super Administrador',
            'email' => 'superadmin@nova.gt',
            'is_superadmin' => true,
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->user->id,
            'branch_id' => $this->branch->id,
            'status' => 'active',
        ]);

        Sanctum::actingAs($this->user);
    }

    public function test_tenant_can_fetch_executive_dashboard_metrics(): void
    {
        $customer = \App\Modules\Crm\Models\Customer::create([
            'tenant_id' => $this->tenant->id,
            'code' => 'CLI-001',
            'name' => 'Corporación Seguros Roffmann',
            'tax_id' => '11223344-5',
            'status' => 'active',
        ]);

        $pipeline = \App\Modules\Crm\Models\Pipeline::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Ventas Corporativas',
            'code' => 'PIPE-CORP',
            'is_default' => true,
        ]);

        $stage = \App\Modules\Crm\Models\PipelineStage::create([
            'tenant_id' => $this->tenant->id,
            'pipeline_id' => $pipeline->id,
            'name' => 'Cierre Ganado',
            'order' => 1,
            'probability' => 100,
            'is_won' => true,
        ]);

        // Create sample opportunity
        Opportunity::create([
            'tenant_id' => $this->tenant->id,
            'customer_id' => $customer->id,
            'pipeline_id' => $pipeline->id,
            'pipeline_stage_id' => $stage->id,
            'code' => 'OPP-001',
            'name' => 'Contrato Anual ERP & CRM',
            'amount' => 14300.00,
            'status' => 'won',
        ]);

        $response = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->getJson('/api/v1/dashboard/executive?period=month');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'data' => [
                    'period',
                    'currency',
                    'financials' => [
                        'total_sales',
                        'total_expenses',
                        'net_profit',
                        'operating_margin',
                    ],
                    'pipeline' => [
                        'total_opportunities',
                        'won_count',
                        'active_count',
                        'won_pipeline_value',
                        'average_deal_size',
                        'conversion_rate',
                    ],
                    'evolution',
                    'origins',
                    'funnel',
                    'recent_transactions',
                    'advisors',
                ],
            ]);
    }

    public function test_dashboard_supports_branch_and_period_filters(): void
    {
        $response = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->getJson("/api/v1/dashboard/executive?period=today&branch_id={$this->branch->id}");

        $response->assertStatus(200)
            ->assertJsonPath('data.period.name', 'today');
    }

    public function test_superadmin_can_update_package_pricing(): void
    {
        $plan = Plan::first();
        $this->assertNotNull($plan);

        $payload = [
            'price_monthly' => 499.00,
            'price_annual' => 4990.00,
            'currency' => 'GTQ',
        ];

        $response = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->putJson("/api/v1/admin/packages/{$plan->id}", $payload);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.price_monthly', '499.0000');

        $this->assertDatabaseHas('plans', [
            'id' => $plan->id,
            'price_monthly' => 499.00,
            'price_annual' => 4990.00,
        ]);
    }

    public function test_superadmin_can_update_addon_module_pricing(): void
    {
        $module = Module::first();
        $this->assertNotNull($module);

        $payload = [
            'addon_price_monthly' => 150.00,
            'addon_price_annual' => 1500.00,
            'requires_approval' => true,
        ];

        $response = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->putJson("/api/v1/admin/modules/{$module->id}/price", $payload);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.addon_price_monthly', '150.00');

        $this->assertDatabaseHas('modules', [
            'id' => $module->id,
            'addon_price_monthly' => 150.00,
            'requires_approval' => true,
        ]);
    }

    public function test_tenant_requests_addon_and_superadmin_authorizes_activation(): void
    {
        $module = Module::where('code', 'WHATSAPP')->first() ?? Module::first();
        $module->update(['addon_price_monthly' => 200.00, 'requires_approval' => true]);

        // 1. Tenant requests activation
        $requestResponse = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson('/api/v1/modules/request-activation', [
                'module_id' => $module->id,
                'notes' => 'Requerimos conectar 3 números corporativos de WhatsApp.',
            ]);

        $requestResponse->assertStatus(201)
            ->assertJsonPath('data.status', 'pending_approval');

        $tenantModule = TenantModule::where('tenant_id', $this->tenant->id)
            ->where('module_id', $module->id)
            ->first();

        $this->assertNotNull($tenantModule);
        $this->assertEquals('pending_approval', $tenantModule->status);

        // 2. Superadmin lists pending requests
        $pendingList = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->getJson('/api/v1/admin/modules/requests');

        $pendingList->assertStatus(200)
            ->assertJsonCount(1, 'data');

        // 3. Superadmin authorizes and activates the module
        $authResponse = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson("/api/v1/admin/modules/{$tenantModule->id}/authorize", [
                'custom_price' => 180.00, // Optional negotiated price
            ]);

        $authResponse->assertStatus(200)
            ->assertJsonPath('data.status', 'active');

        $this->assertDatabaseHas('tenant_modules', [
            'id' => $tenantModule->id,
            'status' => 'active',
            'addon_price_applied' => 180.00,
        ]);
    }

    public function test_superadmin_can_reject_module_activation(): void
    {
        $module = Module::first();

        $tenantModule = TenantModule::create([
            'tenant_id' => $this->tenant->id,
            'module_id' => $module->id,
            'status' => 'pending_approval',
            'requested_at' => now(),
        ]);

        $response = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson("/api/v1/admin/modules/{$tenantModule->id}/reject", [
                'reason' => 'Plan actual no califica para este conector.',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'rejected');

        $this->assertDatabaseHas('tenant_modules', [
            'id' => $tenantModule->id,
            'status' => 'rejected',
        ]);
    }
}
