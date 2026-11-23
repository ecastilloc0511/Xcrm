<?php

namespace Tests\Feature;

use App\Core\Models\Module;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use Database\Seeders\ModuleCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ModuleLicensingTest extends TestCase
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

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-a',
            'commercial_name' => 'Empresa Alfa',
            'status' => 'active',
        ]);
        $this->userA = User::create([
            'name' => 'Admin Alfa',
            'email' => 'alfa@test.com',
            'password' => bcrypt('secret123'),
        ]);
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'status' => 'active',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-b',
            'commercial_name' => 'Empresa Beta',
            'status' => 'active',
        ]);
        $this->userB = User::create([
            'name' => 'Admin Beta',
            'email' => 'beta@test.com',
            'password' => bcrypt('secret123'),
        ]);
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'status' => 'active',
        ]);
    }

    public function test_tenant_can_list_modules_with_activation_status(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/modules');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'code',
                        'name',
                        'category',
                        'is_core',
                        'dependencies',
                        'is_active',
                        'status',
                    ]
                ]
            ]);
    }

    public function test_tenant_cannot_activate_module_if_dependencies_are_missing(): void
    {
        // Intentar activar CRM_QUOTES sin activar CRM_CLIENTS ni CRM_OPPORTUNITIES
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/modules/CRM_QUOTES/activate');

        $response->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('error.code', 'MODULE_ACTIVATION_FAILED');
    }

    public function test_access_to_module_is_blocked_when_module_is_inactive(): void
    {
        // Acceder a endpoint de cotizaciones sin tener activo CRM_QUOTES
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/quotes-preview');

        $response->assertStatus(403)
            ->assertJsonPath('error.code', 'MODULE_NOT_ACTIVE');
    }

    public function test_access_to_module_is_granted_once_dependencies_and_module_are_activated(): void
    {
        // 1. Activar dependencias en orden
        $this->moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $this->moduleManager->activateModule($this->tenantA, 'CRM_PIPELINES');
        $this->moduleManager->activateModule($this->tenantA, 'CRM_OPPORTUNITIES');

        // 2. Activar CRM_QUOTES
        $responseActivate = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->postJson('/api/v1/modules/CRM_QUOTES/activate');

        $responseActivate->assertStatus(200)
            ->assertJsonPath('success', true);

        // 3. Probar acceso al endpoint protegido
        $responseAccess = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/quotes-preview');

        $responseAccess->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.feature', 'Generador de Cotizaciones FEL');
    }

    public function test_module_activation_is_strictly_isolated_between_tenants(): void
    {
        // Tenant A activa CRM_QUOTES con sus dependencias
        $this->moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $this->moduleManager->activateModule($this->tenantA, 'CRM_PIPELINES');
        $this->moduleManager->activateModule($this->tenantA, 'CRM_OPPORTUNITIES');
        $this->moduleManager->activateModule($this->tenantA, 'CRM_QUOTES');

        // Tenant A tiene acceso
        $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->id)
            ->getJson('/api/v1/crm/quotes-preview')
            ->assertStatus(200);

        // Tenant B intenta acceder con su propio contexto y DEBE recibir 403
        $this->actingAs($this->userB)
            ->withHeader('X-Tenant-ID', $this->tenantB->id)
            ->getJson('/api/v1/crm/quotes-preview')
            ->assertStatus(403)
            ->assertJsonPath('error.code', 'MODULE_NOT_ACTIVE');
    }
}

