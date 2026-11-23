<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Models\User;
use App\Modules\Integrations\Models\IntegrationProvider;
use App\Modules\Integrations\Models\TenantIntegration;
use Database\Seeders\IntegrationProviderSeeder;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Tests\TestCase;

class IntegrationHubTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Branch $branchA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);
        $this->seed(IntegrationProviderSeeder::class);

        // Tenant A: Corporación Soluciones
        $this->tenantA = Tenant::create([
            'slug' => 'corporacion-soluciones',
            'commercial_name' => 'Corporación Soluciones GT',
            'legal_name' => 'Corporación Soluciones S.A.',
            'tax_id' => '10293847-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'Z10',
            'name' => 'Sede Central Zona 10',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'role_id' => 1,
            'status' => 'active',
        ]);

        // Tenant B: Rival Motors
        $this->tenantB = Tenant::create([
            'slug' => 'rival-motors',
            'commercial_name' => 'Rival Motors',
            'legal_name' => 'Rival Motors S.A.',
            'tax_id' => '99887766-1',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);
    }

    public function test_can_list_integration_providers(): void
    {
        $res = $this->actingAs($this->userA)
            ->getJson('/api/v1/integrations/providers', [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertOk()
            ->assertJsonPath('data.0.status', 'active');

        $codes = collect($res->json('data'))->pluck('code')->toArray();
        $this->assertContains('meta_whatsapp', $codes);
        $this->assertContains('google_calendar', $codes);
        $this->assertContains('resend_email', $codes);
    }

    public function test_can_connect_provider_encrypting_credentials(): void
    {
        $provider = IntegrationProvider::where('code', 'meta_whatsapp')->firstOrFail();

        $payload = [
            'provider_id' => $provider->id,
            'name' => 'Línea de Ventas WhatsApp',
            'credentials' => [
                'access_token' => 'mock_secret_meta_token_12345',
                'phone_number_id' => '1092837465',
                'waba_id' => '5544332211',
            ],
        ];

        $res = $this->actingAs($this->userA)
            ->postJson('/api/v1/integrations/connections', $payload, [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertCreated()
            ->assertJsonPath('data.name', 'Línea de Ventas WhatsApp')
            ->assertJsonPath('data.status', 'connected');

        // Verificar que NO se expongan las credenciales en la respuesta JSON
        $this->assertArrayNotHasKey('encrypted_credentials', $res->json('data'));
        $this->assertArrayNotHasKey('credentials', $res->json('data'));

        // Verificar almacenamiento cifrado en la base de datos
        $integration = TenantIntegration::where('tenant_id', $this->tenantA->id)->firstOrFail();
        $this->assertNotNull($integration->encrypted_credentials);
        $this->assertStringNotContainsString('mock_secret_meta_token_12345', $integration->encrypted_credentials);

        // Verificar que el método seguro getDecryptedCredentials descifre correctamente
        $decrypted = $integration->getDecryptedCredentials();
        $this->assertEquals('mock_secret_meta_token_12345', $decrypted['access_token']);
        $this->assertEquals('1092837465', $decrypted['phone_number_id']);
    }

    public function test_can_test_active_connection(): void
    {
        $provider = IntegrationProvider::where('code', 'meta_whatsapp')->firstOrFail();

        $integration = new TenantIntegration([
            'tenant_id' => $this->tenantA->id,
            'provider_id' => $provider->id,
            'name' => 'Canal WhatsApp Soporte',
            'status' => 'connected',
        ]);
        $integration->setCredentials([
            'access_token' => 'mock_token',
            'phone_number_id' => '998877',
        ]);
        $integration->save();

        $res = $this->actingAs($this->userA)
            ->postJson("/api/v1/integrations/connections/{$integration->id}/test", [], [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertOk()
            ->assertJsonPath('data.success', true);

        $this->assertNotNull($integration->fresh()->last_sync_at);
    }

    public function test_cannot_connect_with_invalid_credentials(): void
    {
        $provider = IntegrationProvider::where('code', 'meta_whatsapp')->firstOrFail();

        // Enviar credenciales incompletas (falta phone_number_id)
        $payload = [
            'provider_id' => $provider->id,
            'name' => 'Canal Inválido',
            'credentials' => [
                'access_token' => 'some_token',
            ],
        ];

        $res = $this->actingAs($this->userA)
            ->postJson('/api/v1/integrations/connections', $payload, [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertStatus(422);
    }

    public function test_can_disconnect_integration(): void
    {
        $provider = IntegrationProvider::where('code', 'resend_email')->firstOrFail();

        $integration = new TenantIntegration([
            'tenant_id' => $this->tenantA->id,
            'provider_id' => $provider->id,
            'name' => 'Email Transaccional',
            'status' => 'connected',
        ]);
        $integration->setCredentials([
            'api_key' => 're_123456',
            'from_email' => 'ventas@empresa.com',
        ]);
        $integration->save();

        $res = $this->actingAs($this->userA)
            ->deleteJson("/api/v1/integrations/connections/{$integration->id}", [], [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertOk();
        $this->assertDatabaseMissing('tenant_integrations', ['id' => $integration->id]);
    }

    public function test_tenant_isolation_zero_data_leak_for_integrations(): void
    {
        $provider = IntegrationProvider::where('code', 'meta_whatsapp')->firstOrFail();

        // Conexión confidencial de Tenant A
        $integrationA = new TenantIntegration([
            'tenant_id' => $this->tenantA->id,
            'provider_id' => $provider->id,
            'name' => 'Línea Privada Tenant A',
            'status' => 'connected',
        ]);
        $integrationA->setCredentials([
            'access_token' => 'secret_token_a',
            'phone_number_id' => '111111',
        ]);
        $integrationA->save();

        // Tenant B consulta conexiones: NO debe ver la conexión de Tenant A
        $resB = $this->actingAs($this->userB)
            ->getJson('/api/v1/integrations/connections', [
                'X-Tenant-ID' => $this->tenantB->id,
            ]);

        $resB->assertOk()
            ->assertJsonMissing(['name' => 'Línea Privada Tenant A']);

        // Tenant B intenta probar la conexión de Tenant A: DEBE responder 404
        $resBTest = $this->actingAs($this->userB)
            ->postJson("/api/v1/integrations/connections/{$integrationA->id}/test", [], [
                'X-Tenant-ID' => $this->tenantB->id,
            ]);

        $resBTest->assertNotFound();
    }
}
