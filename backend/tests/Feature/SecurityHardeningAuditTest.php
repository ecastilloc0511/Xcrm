<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Subscription;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SecurityHardeningAuditTest extends TestCase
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
            'slug' => 'empresa-segura-a',
            'commercial_name' => 'Empresa Segura Alfa',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'name' => 'Sucursal Alfa',
            'code' => 'ALFA-01',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create(['email' => 'user.a@alfa.com']);
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'branch_id' => $branchA->id,
            'status' => 'active',
            'is_owner' => true,
        ]);
        Subscription::create([
            'tenant_id' => $this->tenantA->id,
            'plan_id' => 'pro',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        $this->customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-A',
            'name' => 'Cliente Alfa Confidencial',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-victima-b',
            'commercial_name' => 'Empresa Victima Beta',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $branchB = Branch::create([
            'tenant_id' => $this->tenantB->id,
            'name' => 'Sucursal Beta',
            'code' => 'BETA-01',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create(['email' => 'user.b@beta.com']);
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'branch_id' => $branchB->id,
            'status' => 'active',
            'is_owner' => true,
        ]);
        Subscription::create([
            'tenant_id' => $this->tenantB->id,
            'plan_id' => 'pro',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        $this->customerB = Customer::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'CLI-B',
            'name' => 'Cliente Beta Super Secreto',
        ]);
    }

    public function test_security_headers_are_present_on_all_api_responses(): void
    {
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->getJson('/api/v1/tenants/current');

        $response->assertOk();
        $response->assertHeader('X-Frame-Options', 'DENY');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-XSS-Protection', '1; mode=block');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    }

    public function test_login_rate_limiting_throttles_brute_force_attempts(): void
    {
        // Realizar 6 intentos fallidos permitidos
        for ($i = 0; $i < 6; $i++) {
            $this->postJson('/api/v1/auth/login', [
                'email' => 'hacker@malicious.com',
                'password' => 'wrong-pass-' . $i,
            ]);
        }

        // El séptimo intento consecutivo debe ser bloqueado por Rate Limiting
        $throttledResponse = $this->postJson('/api/v1/auth/login', [
            'email' => 'hacker@malicious.com',
            'password' => 'wrong-pass-7',
        ]);

        $throttledResponse->assertStatus(429); // 429 Too Many Requests
    }

    public function test_unauthenticated_request_cannot_bypass_or_access_tenant_resources(): void
    {
        $response = $this->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->getJson('/api/v1/branches');

        $response->assertUnauthorized();
    }

    public function test_spoofed_tenant_header_by_non_member_is_strictly_forbidden(): void
    {
        // Usuario A autenticado intenta consultar recursos de Tenant B enviando cabecera de Tenant B
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantB->slug)
            ->getJson('/api/v1/branches');

        $response->assertForbidden();
        $response->assertJsonPath('error.code', 'NOT_A_TENANT_MEMBER');
    }

    public function test_cross_tenant_resource_id_in_url_returns_404_not_found_zero_leak(): void
    {
        // Usuario A autenticado en Tenant A intenta consultar el ID del Cliente B de Tenant B
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->getJson("/api/v1/crm/customers/{$this->customerB->id}");

        // Regla Zero-Leak Mandatoria: Responder 404 (nunca 403, para no confirmar la existencia del ID)
        $response->assertNotFound();
    }

    public function test_cross_tenant_foreign_key_injection_is_rejected_by_validator(): void
    {
        // Activar módulos necesarios usando ModuleManager
        $moduleManager = app(\App\Core\Services\ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'CRM_CLIENTS');
        $moduleManager->activateModule($this->tenantA, 'CRM_PIPELINES');
        $moduleManager->activateModule($this->tenantA, 'CRM_OPPORTUNITIES');

        $pipeline = \App\Modules\Crm\Models\Pipeline::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'PIPE-TEST',
            'name' => 'Embudo Alfa',
            'is_default' => true,
        ]);
        $stage = \App\Modules\Crm\Models\PipelineStage::create([
            'tenant_id' => $this->tenantA->id,
            'pipeline_id' => $pipeline->id,
            'name' => 'Etapa Inicial',
            'position' => 1,
            'probability' => 20,
        ]);

        // Usuario A intenta inyectar el customer_id de Tenant B
        $response = $this->actingAs($this->userA)
            ->withHeader('X-Tenant-ID', $this->tenantA->slug)
            ->postJson('/api/v1/crm/opportunities', [
                'code' => 'OPP-INTRUSION',
                'name' => 'Ataque IDOR BOLA',
                'customer_id' => $this->customerB->id, // Pertenece a Tenant B!
                'pipeline_id' => $pipeline->id,
                'pipeline_stage_id' => $stage->id,
                'amount' => 1000,
            ]);

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors(['customer_id']);
    }
}
