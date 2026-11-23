<?php

namespace Tests\Feature;

use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use Database\Seeders\ModuleCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerManagementTest extends TestCase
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
    }

    public function test_tenant_can_only_view_their_own_customers(): void
    {
        Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-001',
            'name' => 'Cliente Exclusivo Alfa',
            'tax_id' => '1234567-8',
        ]);

        Customer::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'CLI-001',
            'name' => 'Cliente Exclusivo Beta',
            'tax_id' => '9876543-2',
        ]);

        // Usuario Alfa consulta clientes
        $responseA = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/customers');

        $responseA->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Cliente Exclusivo Alfa')
            ->assertJsonMissing(['name' => 'Cliente Exclusivo Beta']);

        // Usuario Beta consulta clientes
        $responseB = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->getJson('/api/v1/crm/customers');

        $responseB->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Cliente Exclusivo Beta')
            ->assertJsonMissing(['name' => 'Cliente Exclusivo Alfa']);
    }

    public function test_customer_creation_auto_scopes_to_tenant_and_creates_contacts(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/crm/customers', [
                'code' => 'CLI-100',
                'name' => 'Distribuidora Central S.A.',
                'commercial_name' => 'Discentro',
                'tax_id' => '5432167-9',
                'email' => 'contacto@discentro.gt',
                'type' => 'company',
                'credit_limit' => 25000.50,
                'contacts' => [
                    [
                        'first_name' => 'Mario',
                        'last_name' => 'García',
                        'position' => 'Gerente de Compras',
                        'email' => 'mario@discentro.gt',
                        'is_primary' => true,
                    ]
                ]
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.code', 'CLI-100')
            ->assertJsonPath('data.tenant_id', $this->tenantA->id)
            ->assertJsonCount(1, 'data.contacts');

        $this->assertDatabaseHas('customers', [
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-100',
        ]);

        $this->assertDatabaseHas('contacts', [
            'tenant_id' => $this->tenantA->id,
            'first_name' => 'Mario',
        ]);
    }

    public function test_cross_tenant_idor_access_returns_404_not_found(): void
    {
        $customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-SECRET',
            'name' => 'Cliente Confidencial Alfa',
        ]);

        // Usuario Beta intenta consultar el recurso de Tenant A -> DEBE ser 404 Not Found (nunca 403)
        $responseShow = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->getJson("/api/v1/crm/customers/{$customerA->id}");

        $responseShow->assertStatus(404);

        // Usuario Beta intenta modificar el recurso de Tenant A -> DEBE ser 404
        $responseUpdate = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->putJson("/api/v1/crm/customers/{$customerA->id}", [
                'name' => 'Ataque IDOR Modificado',
            ]);

        $responseUpdate->assertStatus(404);

        // Usuario Beta intenta eliminar el recurso de Tenant A -> DEBE ser 404
        $responseDelete = $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->deleteJson("/api/v1/crm/customers/{$customerA->id}");

        $responseDelete->assertStatus(404);
    }

    public function test_same_code_allowed_in_different_tenants_but_unique_within_same_tenant(): void
    {
        // 1. Alfa crea CLI-01
        $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/crm/customers', [
                'code' => 'CLI-01',
                'name' => 'Cliente Alfa 1',
            ])->assertStatus(201);

        // 2. Beta crea CLI-01 (debe permitirse por pertenecer a otra empresa)
        $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->postJson('/api/v1/crm/customers', [
                'code' => 'CLI-01',
                'name' => 'Cliente Beta 1',
            ])->assertStatus(201);

        // 3. Alfa intenta duplicar CLI-01 (debe fallar con 422)
        $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/crm/customers', [
                'code' => 'CLI-01',
                'name' => 'Cliente Alfa Duplicado',
            ])->assertStatus(422)
            ->assertJsonValidationErrors(['code']);
    }

    public function test_access_blocked_if_crm_clients_module_is_deactivated(): void
    {
        $this->moduleManager->deactivateModule($this->tenantA, 'CRM_CLIENTS');

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/customers');

        $response->assertStatus(403)
            ->assertJsonPath('error.code', 'MODULE_NOT_ACTIVE');
    }

    public function test_can_fetch_full_360_profile_of_customer(): void
    {
        $customer = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-360-TEST',
            'name' => 'Cliente Perfil 360',
            'tax_id' => '12345678',
        ]);

        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson("/api/v1/crm/customers/{$customer->id}/full-profile");

        $response->assertOk();
        $response->assertJsonPath('success', true);
        $response->assertJsonPath('data.customer.name', 'Cliente Perfil 360');
        $this->assertArrayHasKey('financial_summary', $response->json('data'));
        $this->assertArrayHasKey('contacts', $response->json('data'));
        $this->assertArrayHasKey('opportunities', $response->json('data'));
        $this->assertArrayHasKey('quotes', $response->json('data'));
        $this->assertArrayHasKey('invoices', $response->json('data'));
        $this->assertArrayHasKey('activities', $response->json('data'));
    }
}

