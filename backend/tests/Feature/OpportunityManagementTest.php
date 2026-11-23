<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Models\Opportunity;
use App\Modules\Crm\Models\Pipeline;
use App\Modules\Crm\Models\PipelineStage;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OpportunityManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Pipeline $pipelineA;
    private PipelineStage $stageA1;
    private PipelineStage $stageA2;
    private Customer $customerA;
    private Pipeline $pipelineB;
    private PipelineStage $stageB1;
    private Customer $customerB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-alfa',
            'commercial_name' => 'Empresa Alfa S.A.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Central Alfa',
            'code' => 'ALFA-01',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'branch_id' => $branchA->id,
            'status' => 'active',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-beta',
            'commercial_name' => 'Empresa Beta S.A.',
            'status' => 'active',
            'currency' => 'USD',
        ]);
        $branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'Central Beta',
            'code' => 'BETA-01',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'branch_id' => $branchB->id,
            'status' => 'active',
        ]);

        $moduleManager = new ModuleManager();
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'CRM_PIPELINES');
        $moduleManager->activateModule($this->tenantA, 'CRM_OPPORTUNITIES');

        $moduleManager->activateModule($this->tenantB, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantB, 'CRM_PIPELINES');
        $moduleManager->activateModule($this->tenantB, 'CRM_OPPORTUNITIES');

        // Pipelines & Customers for Tenant A
        $this->pipelineA = Pipeline::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Ventas Alfa',
            'code' => 'PIPE-ALFA',
            'is_default' => true,
            'status' => 'active',
        ]);
        $this->stageA1 = PipelineStage::create([
            'tenant_id' => $this->tenantA->id,
            'pipeline_id' => $this->pipelineA->id,
            'name' => 'Contacto Inicial',
            'order' => 1,
            'probability' => 20,
            'color' => '#3b82f6',
        ]);
        $this->stageA2 = PipelineStage::create([
            'tenant_id' => $this->tenantA->id,
            'pipeline_id' => $this->pipelineA->id,
            'name' => 'Ganada',
            'order' => 2,
            'probability' => 100,
            'color' => '#10b981',
            'is_won' => true,
        ]);
        $this->customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CUST-A-01',
            'name' => 'Cliente Alfa 1',
            'type' => 'company',
            'status' => 'active',
        ]);

        // Pipelines & Customers for Tenant B
        $this->pipelineB = Pipeline::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'Ventas Beta',
            'code' => 'PIPE-BETA',
            'is_default' => true,
            'status' => 'active',
        ]);
        $this->stageB1 = PipelineStage::create([
            'tenant_id' => $this->tenantB->id,
            'pipeline_id' => $this->pipelineB->id,
            'name' => 'Propuesta Beta',
            'order' => 1,
            'probability' => 40,
            'color' => '#6366f1',
        ]);
        $this->customerB = Customer::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'CUST-B-01',
            'name' => 'Cliente Beta 1',
            'type' => 'company',
            'status' => 'active',
        ]);
    }

    public function test_user_can_create_and_list_opportunities_in_their_tenant(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/crm/opportunities', [
                'code' => 'OPP-A-001',
                'name' => 'Licenciamiento Anual Alfa',
                'customer_id' => $this->customerA->id,
                'pipeline_id' => $this->pipelineA->id,
                'pipeline_stage_id' => $this->stageA1->id,
                'amount' => 15000.50,
                'currency' => 'GTQ',
                'notes' => 'Oportunidad prometedora.',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.code', 'OPP-A-001')
            ->assertJsonPath('data.name', 'Licenciamiento Anual Alfa')
            ->assertJsonPath('data.amount', 15000.5)
            ->assertJsonPath('data.currency', 'GTQ')
            ->assertJsonPath('data.probability', 20);

        $listResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/opportunities');

        $listResponse->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'OPP-A-001');
    }

    public function test_strict_zero_leak_cannot_view_or_update_opportunity_from_other_tenant(): void
    {
        $oppB = Opportunity::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'OPP-B-SECRET',
            'name' => 'Contrato Confidencial Beta',
            'customer_id' => $this->customerB->id,
            'pipeline_id' => $this->pipelineB->id,
            'pipeline_stage_id' => $this->stageB1->id,
            'amount' => 500000.00,
            'currency' => 'USD',
        ]);

        // Tenant A intenta consultar oportunidad de Tenant B -> DEBE ser 404
        $viewResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson("/api/v1/crm/opportunities/{$oppB->id}");

        $viewResponse->assertNotFound();

        // Tenant A intenta modificar oportunidad de Tenant B -> DEBE ser 404
        $updateResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->putJson("/api/v1/crm/opportunities/{$oppB->id}", [
                'name' => 'Intento de Hack',
            ]);

        $updateResponse->assertNotFound();
    }

    public function test_cannot_create_opportunity_with_foreign_customer_or_stage_from_other_tenant(): void
    {
        // Intento de asociar un cliente de Tenant B dentro de Tenant A
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/crm/opportunities', [
                'code' => 'OPP-CROSS-TENANT',
                'name' => 'Hack de Inquilino',
                'customer_id' => $this->customerB->id, // Pertenece a Tenant B!
                'pipeline_id' => $this->pipelineA->id,
                'pipeline_stage_id' => $this->stageA1->id,
                'amount' => 1000.00,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['customer_id']);
    }

    public function test_can_mark_opportunity_as_won_and_lost(): void
    {
        $opportunity = Opportunity::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'OPP-A-DEAL',
            'name' => 'Negocio Alfa',
            'customer_id' => $this->customerA->id,
            'pipeline_id' => $this->pipelineA->id,
            'pipeline_stage_id' => $this->stageA1->id,
            'amount' => 25000.00,
            'currency' => 'GTQ',
            'status' => 'open',
        ]);

        // Marcar como ganada
        $wonResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson("/api/v1/crm/opportunities/{$opportunity->id}/won", [
                'notes' => 'Firma de contrato realizada exitosamente.',
            ]);

        $wonResponse->assertOk()
            ->assertJsonPath('data.status', 'won')
            ->assertJsonPath('data.probability', 100);

        // Marcar como perdida
        $lostResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson("/api/v1/crm/opportunities/{$opportunity->id}/lost", [
                'reason' => 'Presupuesto insuficiente del cliente',
            ]);

        $lostResponse->assertOk()
            ->assertJsonPath('data.status', 'lost')
            ->assertJsonPath('data.probability', 0)
            ->assertJsonPath('data.lost_reason', 'Presupuesto insuficiente del cliente');
    }

    public function test_opportunity_endpoints_are_gated_by_crm_opportunities_module(): void
    {
        $moduleManager = new ModuleManager();
        $moduleManager->deactivateModule($this->tenantA, 'CRM_OPPORTUNITIES');

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/opportunities');

        $response->assertStatus(403)
            ->assertJsonPath('error.code', 'MODULE_NOT_ACTIVE');
    }
}
