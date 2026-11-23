<?php

namespace Tests\Feature;

use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Lead;
use Database\Seeders\ModuleCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LeadManagementTest extends TestCase
{
    use RefreshDatabase;

    protected Tenant $tenantA;
    protected Tenant $tenantB;
    protected User $userA;
    protected User $userB;
    protected ModuleManager $moduleManager;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(ModuleCatalogSeeder::class);
        $this->moduleManager = new ModuleManager();

        // 1. Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-a',
            'commercial_name' => 'Empresa Alfa S.A.',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->userA = User::create([
            'name' => 'Vendedor Alfa',
            'email' => 'alfa@empresa.com',
            'password' => bcrypt('password123'),
        ]);
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'status' => 'active',
        ]);
        $this->moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $this->moduleManager->activateModule($this->tenantA, 'CRM_LEADS');

        // 2. Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-b',
            'commercial_name' => 'Empresa Beta S.A.',
            'status' => 'active',
            'currency' => 'USD',
        ]);
        $this->userB = User::create([
            'name' => 'Vendedor Beta',
            'email' => 'beta@empresa.com',
            'password' => bcrypt('password123'),
        ]);
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'status' => 'active',
        ]);
        $this->moduleManager->activateModule($this->tenantB, 'CRM_CLIENTS');
        $this->moduleManager->activateModule($this->tenantB, 'CRM_LEADS');
    }

    public function test_tenant_can_only_view_their_own_leads(): void
    {
        Lead::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'LEAD-001',
            'title' => 'Interés en Software CRM Alfa',
            'first_name' => 'Juan',
            'last_name' => 'Pérez',
            'email' => 'juan@alfa.com',
        ]);

        Lead::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'LEAD-001',
            'title' => 'Interés en Solución Cloud Beta',
            'first_name' => 'Pedro',
            'last_name' => 'Gómez',
            'email' => 'pedro@beta.com',
        ]);

        // Usuario Alfa consulta prospectos
        $responseA = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/leads');

        $responseA->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Interés en Software CRM Alfa')
            ->assertJsonMissing(['title' => 'Interés en Solución Cloud Beta']);

        // Usuario Beta consulta prospectos
        $responseB = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->getJson('/api/v1/crm/leads');

        $responseB->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Interés en Solución Cloud Beta')
            ->assertJsonMissing(['title' => 'Interés en Software CRM Alfa']);
    }

    public function test_lead_creation_auto_scopes_to_current_tenant(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/crm/leads', [
                'code' => 'LEAD-NEW-01',
                'title' => 'Cotización de 50 Licencias',
                'first_name' => 'Rodrigo',
                'last_name' => 'Méndez',
                'company_name' => 'Corporación Méndez',
                'email' => 'rodrigo@mendez.com',
                'phone' => '+502 5555-1234',
                'source' => 'whatsapp',
                'rating' => 'hot',
                'estimated_value' => 35000.00,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.code', 'LEAD-NEW-01')
            ->assertJsonPath('data.tenant_id', $this->tenantA->id)
            ->assertJsonPath('data.rating', 'hot');

        $this->assertDatabaseHas('leads', [
            'tenant_id' => $this->tenantA->id,
            'code' => 'LEAD-NEW-01',
            'source' => 'whatsapp',
        ]);
    }

    public function test_cross_tenant_idor_access_to_lead_returns_404(): void
    {
        $leadA = Lead::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'LEAD-SECRET',
            'title' => 'Trato Confidencial Alfa',
            'first_name' => 'Luis',
        ]);

        // Usuario Beta intenta consultar el Lead de Alfa -> 404
        $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->getJson("/api/v1/crm/leads/{$leadA->id}")
            ->assertStatus(404);

        // Usuario Beta intenta modificar el Lead de Alfa -> 404
        $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->putJson("/api/v1/crm/leads/{$leadA->id}", [
                'title' => 'Intento Hack IDOR',
            ])->assertStatus(404);

        // Usuario Beta intenta convertir el Lead de Alfa -> 404
        $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->postJson("/api/v1/crm/leads/{$leadA->id}/convert", [])
            ->assertStatus(404);
    }

    public function test_lead_can_be_converted_to_customer_atomically(): void
    {
        $lead = Lead::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'LEAD-CONV',
            'title' => 'Interés en Contrato Anual',
            'first_name' => 'Alejandro',
            'last_name' => 'Morales',
            'company_name' => 'Inversiones Morales S.A.',
            'email' => 'alejandro@morales.gt',
            'phone' => '+502 2400-9900',
            'status' => 'qualified',
        ]);

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson("/api/v1/crm/leads/{$lead->id}/convert", [
                'code' => 'CLI-MORALES',
                'tax_id' => '9827364-1',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.customer.code', 'CLI-MORALES')
            ->assertJsonPath('data.customer.name', 'Inversiones Morales S.A.')
            ->assertJsonPath('data.customer.tax_id', '9827364-1')
            ->assertJsonPath('data.lead.status', 'converted');

        $this->assertDatabaseHas('customers', [
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-MORALES',
        ]);

        $this->assertDatabaseHas('leads', [
            'id' => $lead->id,
            'status' => 'converted',
        ]);
    }

    public function test_access_blocked_if_crm_leads_module_is_deactivated(): void
    {
        $this->moduleManager->deactivateModule($this->tenantA, 'CRM_LEADS');

        $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/leads')
            ->assertStatus(403)
            ->assertJsonPath('error.code', 'MODULE_NOT_ACTIVE');
    }
}

