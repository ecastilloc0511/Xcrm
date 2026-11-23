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
use App\Modules\Crm\Models\Quote;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuoteManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Customer $customerA;
    private Customer $customerB;
    private Opportunity $opportunityA;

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
            'is_owner' => true,
        ]);

        $this->customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-001',
            'name' => 'Corporación Alfa Cliente',
            'commercial_name' => 'Alfa Cliente',
            'tax_id' => '1234567-8',
            'status' => 'active',
        ]);

        $pipelineA = Pipeline::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'PIPE-ALFA',
            'name' => 'Embudo Ventas Alfa',
            'is_default' => true,
        ]);
        $stageA = PipelineStage::create([
            'tenant_id' => $this->tenantA->id,
            'pipeline_id' => $pipelineA->id,
            'name' => 'Propuesta Enviada',
            'position' => 1,
            'probability' => 50,
        ]);
        $this->opportunityA = Opportunity::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'OPP-001',
            'name' => 'Implementación Servidores Alfa',
            'customer_id' => $this->customerA->id,
            'pipeline_id' => $pipelineA->id,
            'pipeline_stage_id' => $stageA->id,
            'amount' => 50000.00,
            'currency' => 'GTQ',
            'probability' => 50,
            'status' => 'open',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-beta',
            'commercial_name' => 'Empresa Beta Ltda.',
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
            'is_owner' => true,
        ]);

        $this->customerB = Customer::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'CLI-B01',
            'name' => 'Cliente de Beta',
            'commercial_name' => 'Beta Client',
            'status' => 'active',
        ]);

        // Activar módulos requeridos para Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'CRM_PIPELINES');
        $moduleManager->activateModule($this->tenantA, 'CRM_OPPORTUNITIES');
        $moduleManager->activateModule($this->tenantA, 'CRM_QUOTES');
    }

    public function test_can_create_quote_with_items_and_recalculate_totals_with_guatemala_iva(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/crm/quotes', [
                'quote_number' => 'COT-2026-0001',
                'title' => 'Propuesta Servicios Cloud y Licencias',
                'customer_id' => $this->customerA->id,
                'opportunity_id' => $this->opportunityA->id,
                'currency' => 'GTQ',
                'issued_date' => '2026-11-03',
                'due_date' => '2026-11-18',
                'items' => [
                    [
                        'description' => 'Servidor Dedicado Cloud Enterprise',
                        'quantity' => 2,
                        'unit_price' => 1000.00, // Subtotal: 2000
                        'discount_percent' => 10.00, // Descuento: 200. Base: 1800
                        'tax_rate' => 12.00, // 12% IVA Guatemala: 216. Total línea: 2016
                    ],
                    [
                        'description' => 'Configuración y Puesta en Marcha',
                        'quantity' => 1,
                        'unit_price' => 500.00, // Subtotal: 500
                        'discount_percent' => 0.00, // Descuento: 0. Base: 500
                        'tax_rate' => 12.00, // 12% IVA: 60. Total línea: 560
                    ],
                ],
            ]);

        $response->assertCreated();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.quote_number', 'COT-2026-0001');
        $response->assertJsonPath('data.status', 'draft');
        
        // Verificaciones matemáticas exactas
        // Subtotal bruto = 2000 + 500 = 2500
        // Descuento total = 200
        // IVA 12% total = 216 + 60 = 276
        // Total neto = 2016 + 560 = 2576
        $response->assertJsonPath('data.subtotal', 2500);
        $response->assertJsonPath('data.discount_total', 200);
        $response->assertJsonPath('data.tax_total', 276);
        $response->assertJsonPath('data.total', 2576);

        $this->assertDatabaseHas('quotes', [
            'tenant_id' => $this->tenantA->id,
            'quote_number' => 'COT-2026-0001',
            'total' => 2576.0000,
        ]);

        $this->assertDatabaseCount('quote_items', 2);
    }

    public function test_cannot_view_or_access_quote_from_another_tenant_zero_leak(): void
    {
        // Crear cotización en Tenant A
        $quoteA = Quote::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'quote_number' => 'COT-CONFIDENCIAL-ALFA',
            'title' => 'Cotización Confidencial',
            'issued_date' => '2026-11-03',
            'status' => 'draft',
            'total' => 10000.00,
        ]);

        // Usuario B del Tenant B intenta consultarla por ID
        $response = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->slug)
            ->getJson("/api/v1/crm/quotes/{$quoteA->id}");

        // Regla Zero-Leak: Retornar 404 Not Found (nunca 403)
        $response->assertNotFound();
    }

    public function test_cannot_create_quote_with_customer_from_another_tenant(): void
    {
        // Tenant A intenta asociar el customer del Tenant B
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/crm/quotes', [
                'quote_number' => 'COT-ILEGAL-01',
                'title' => 'Intento de Fuga Cruzada',
                'customer_id' => $this->customerB->id, // Pertenece a Tenant B!
                'issued_date' => '2026-11-03',
                'items' => [
                    [
                        'description' => 'Servicio',
                        'quantity' => 1,
                        'unit_price' => 100,
                    ],
                ],
            ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['customer_id']);
    }

    public function test_quote_status_transitions_sent_accepted_and_wins_opportunity(): void
    {
        $quote = Quote::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'opportunity_id' => $this->opportunityA->id,
            'quote_number' => 'COT-GANADORA-01',
            'title' => 'Propuesta Final Aprobada',
            'issued_date' => '2026-11-03',
            'status' => 'draft',
            'total' => 15000.00,
        ]);

        // 1. Enviar
        $sendResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson("/api/v1/crm/quotes/{$quote->id}/send");

        $sendResponse->assertOk();
        $sendResponse->assertJsonPath('data.status', 'sent');

        // 2. Aceptar
        $acceptResponse = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson("/api/v1/crm/quotes/{$quote->id}/accept");

        $acceptResponse->assertOk();
        $acceptResponse->assertJsonPath('data.status', 'accepted');

        // Comprobar que la oportunidad vinculada pasó automáticamente a 'won'
        $this->opportunityA->refresh();
        $this->assertEquals('won', $this->opportunityA->status);
        $this->assertNotNull($this->opportunityA->won_at);
    }

    public function test_quote_endpoints_blocked_when_crm_quotes_module_is_not_active(): void
    {
        // Desactivar módulo CRM_QUOTES en Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->deactivateModule($this->tenantA, 'CRM_QUOTES');

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->getJson('/api/v1/crm/quotes');

        $response->assertForbidden();
        $response->assertJsonPath('error.code', 'MODULE_NOT_ACTIVE');
    }
}
