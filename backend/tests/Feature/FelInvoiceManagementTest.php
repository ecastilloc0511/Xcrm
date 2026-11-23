<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Subscription;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Models\Quote;
use App\Modules\Crm\Models\QuoteItem;
use App\Modules\Fiscal\Models\Invoice;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FelInvoiceManagementTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Customer $customerA;
    private Customer $customerB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-fel-a',
            'commercial_name' => 'Comercial Alfa Guatemala',
            'legal_name' => 'Comercial Alfa Guatemala S.A.',
            'tax_id' => '10293847-5',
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
        Subscription::create([
            'tenant_id' => $this->tenantA->id,
            'plan_id' => 'enterprise',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        $this->customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-A',
            'name' => 'Cliente Corporativo Alfa',
            'tax_id' => '8765432-1',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-fel-b',
            'commercial_name' => 'Empresa Beta Ltda.',
            'status' => 'active',
            'currency' => 'GTQ',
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
        Subscription::create([
            'tenant_id' => $this->tenantB->id,
            'plan_id' => 'enterprise',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        $this->customerB = Customer::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'CLI-B',
            'name' => 'Cliente Beta',
        ]);

        // Activar módulo FEL_GT para Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'FEL_GT');
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'CRM_PIPELINES');
        $moduleManager->activateModule($this->tenantA, 'CRM_OPPORTUNITIES');
        $moduleManager->activateModule($this->tenantA, 'CRM_QUOTES');
    }

    public function test_can_create_draft_invoice_with_items_and_iva_calculation(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/fiscal/invoices', [
                'internal_code' => 'FAC-2026-0001',
                'dte_type' => 'FACT',
                'customer_id' => $this->customerA->id,
                'receiver_tax_id' => '8765432-1',
                'receiver_name' => 'Cliente Corporativo Alfa',
                'receiver_address' => 'Zona 10, Guatemala',
                'currency' => 'GTQ',
                'items' => [
                    [
                        'item_type' => 'servicio',
                        'description' => 'Licenciamiento Anual XPERTS CRM',
                        'quantity' => 1,
                        'unit_price' => 1000.00,
                        'discount_amount' => 100.00, // Base: 900
                        'tax_rate' => 12.00, // IVA 12%: 108. Total: 1008
                    ],
                ],
            ]);

        $response->assertCreated();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'draft');
        $response->assertJsonPath('data.subtotal', 1000);
        $response->assertJsonPath('data.discount_total', 100);
        $response->assertJsonPath('data.tax_total', 108);
        $response->assertJsonPath('data.total', 1008);

        $this->assertDatabaseHas('invoices', [
            'tenant_id' => $this->tenantA->id,
            'internal_code' => 'FAC-2026-0001',
            'status' => 'draft',
            'total' => 1008.0000,
        ]);
    }

    public function test_can_certify_invoice_generating_sat_uuid_and_xml_dte(): void
    {
        $invoice = Invoice::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'internal_code' => 'FAC-2026-0002',
            'dte_type' => 'FACT',
            'status' => 'draft',
            'receiver_tax_id' => 'CF',
            'receiver_name' => 'Consumidor Final',
            'subtotal' => 500,
            'tax_total' => 60,
            'total' => 560,
            'issued_at' => now(),
        ]);

        $invoice->items()->create([
            'tenant_id' => $this->tenantA->id,
            'description' => 'Servicios de Consultoría',
            'quantity' => 1,
            'unit_price' => 500,
            'tax_rate' => 12,
            'tax_amount' => 60,
            'line_total' => 560,
        ]);

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson("/api/v1/fiscal/invoices/{$invoice->id}/certify");

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.status', 'certified');
        
        $invoice->refresh();
        $this->assertEquals('certified', $invoice->status);
        $this->assertNotNull($invoice->dte_uuid);
        $this->assertNotNull($invoice->dte_series);
        $this->assertNotNull($invoice->dte_number);
        $this->assertNotNull($invoice->certified_at);
        $this->assertStringContainsString('GTDocumento', $invoice->xml_signed);
        $this->assertStringContainsString('SAT-GUATEMALA', $invoice->xml_signed);
    }

    public function test_can_annul_certified_invoice_with_sat_reason(): void
    {
        $invoice = Invoice::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'internal_code' => 'FAC-2026-0003',
            'dte_type' => 'FACT',
            'status' => 'certified',
            'dte_uuid' => 'A1B2C3D4-E5F6-7890-ABCD-EF1234567890',
            'dte_series' => 'SERIE01',
            'dte_number' => '12345678',
            'receiver_tax_id' => 'CF',
            'receiver_name' => 'Consumidor Final',
            'total' => 100,
            'issued_at' => now(),
            'certified_at' => now(),
        ]);

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson("/api/v1/fiscal/invoices/{$invoice->id}/annul", [
                'reason' => 'Error en datos fiscales del cliente solicitado antes de 24 horas',
            ]);

        $response->assertOk();
        $response->assertJsonPath('data.status', 'annulled');
        $this->assertDatabaseHas('invoices', [
            'id' => $invoice->id,
            'status' => 'annulled',
            'annulment_reason' => 'Error en datos fiscales del cliente solicitado antes de 24 horas',
        ]);
    }

    public function test_can_create_invoice_automatically_from_accepted_quote(): void
    {
        $quote = Quote::create([
            'tenant_id' => $this->tenantA->id,
            'customer_id' => $this->customerA->id,
            'quote_number' => 'COT-A-FACTURAR',
            'title' => 'Propuesta Comercial Aprobada',
            'status' => 'accepted',
            'currency' => 'GTQ',
            'subtotal' => 2000,
            'discount_total' => 0,
            'tax_total' => 240,
            'total' => 2240,
            'issued_date' => now()->toDateString(),
        ]);

        QuoteItem::create([
            'tenant_id' => $this->tenantA->id,
            'quote_id' => $quote->id,
            'description' => 'Servidores Dedicados',
            'quantity' => 2,
            'unit_price' => 1000,
            'tax_rate' => 12,
            'tax_amount' => 240,
            'line_total' => 2240,
        ]);

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson("/api/v1/fiscal/invoices/from-quote/{$quote->id}");

        $response->assertCreated();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.total', 2240);
        $response->assertJsonPath('data.status', 'draft');
        $response->assertJsonPath('data.quote.quote_number', 'COT-A-FACTURAR');

        $this->assertDatabaseHas('invoices', [
            'tenant_id' => $this->tenantA->id,
            'quote_id' => $quote->id,
            'total' => 2240.0000,
        ]);
    }

    public function test_cannot_access_or_certify_invoice_of_another_tenant_zero_leak(): void
    {
        $invoiceB = Invoice::create([
            'tenant_id' => $this->tenantB->id,
            'customer_id' => $this->customerB->id,
            'internal_code' => 'FAC-B-SECRETO',
            'receiver_tax_id' => 'CF',
            'receiver_name' => 'Cliente B',
            'total' => 500,
            'issued_at' => now(),
        ]);

        // Usuario A intenta acceder a factura de Tenant B
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->getJson("/api/v1/fiscal/invoices/{$invoiceB->id}");

        $response->assertNotFound();
    }

    public function test_access_blocked_when_fel_gt_module_is_inactive(): void
    {
        $moduleManager = app(ModuleManager::class);
        $moduleManager->deactivateModule($this->tenantA, 'FEL_GT');

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->getJson('/api/v1/fiscal/invoices');

        $response->assertForbidden();
        $response->assertJsonPath('error.code', 'MODULE_NOT_ACTIVE');
    }
}
