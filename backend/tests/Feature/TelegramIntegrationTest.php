<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Models\User;
use App\Modules\Integrations\Models\IntegrationProvider;
use App\Modules\Integrations\Models\TenantIntegration;
use Database\Seeders\IntegrationProviderSeeder;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Crypt;
use Tests\TestCase;

class TelegramIntegrationTest extends TestCase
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

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'tech-corp',
            'commercial_name' => 'Tech Corp GT',
            'legal_name' => 'Tech Corp S.A.',
            'tax_id' => '11223344-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        $this->branchA = Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CENTRAL',
            'name' => 'Sede Central',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'role_id' => 1,
            'status' => 'active',
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'otra-empresa',
            'commercial_name' => 'Otra Empresa GT',
            'legal_name' => 'Otra Empresa S.A.',
            'tax_id' => '55667788-9',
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

    public function test_telegram_provider_is_available_in_catalog(): void
    {
        $res = $this->actingAs($this->userA)
            ->getJson('/api/v1/integrations/providers?category=messaging', [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertOk();
        $codes = collect($res->json('data'))->pluck('code')->toArray();
        $this->assertContains('telegram_bot', $codes);
        $this->assertContains('meta_whatsapp', $codes);
    }

    public function test_can_connect_telegram_bot_encrypting_token(): void
    {
        $provider = IntegrationProvider::where('code', 'telegram_bot')->firstOrFail();

        $payload = [
            'provider_id' => $provider->id,
            'name' => 'Bot de Ventas Telegram',
            'credentials' => [
                'bot_token' => 'mock_123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ',
            ],
        ];

        $res = $this->actingAs($this->userA)
            ->postJson('/api/v1/integrations/connections', $payload, [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertCreated()
            ->assertJsonPath('data.name', 'Bot de Ventas Telegram')
            ->assertJsonPath('data.status', 'connected');

        // Validar que se guardó encriptado en base de datos
        $integration = TenantIntegration::where('tenant_id', $this->tenantA->id)->firstOrFail();
        $this->assertStringNotContainsString('mock_123456789', $integration->encrypted_credentials);

        // Desencriptar para verificar integridad
        $decrypted = $integration->getDecryptedCredentials();
        $this->assertEquals('mock_123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ', $decrypted['bot_token']);
    }

    public function test_rejects_empty_telegram_bot_token(): void
    {
        $provider = IntegrationProvider::where('code', 'telegram_bot')->firstOrFail();

        $payload = [
            'provider_id' => $provider->id,
            'name' => 'Bot Vacío',
            'credentials' => [
                'bot_token' => '',
            ],
        ];

        $res = $this->actingAs($this->userA)
            ->postJson('/api/v1/integrations/connections', $payload, [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertStatus(422)
            ->assertJsonPath('message', 'Error al validar las credenciales con el proveedor: Falta la credencial requerida: bot_token es obligatorio.');
    }

    public function test_tenant_isolation_for_telegram_bot_connection(): void
    {
        $provider = IntegrationProvider::where('code', 'telegram_bot')->firstOrFail();

        // Tenant A conecta Telegram
        $integrationA = new TenantIntegration([
            'tenant_id' => $this->tenantA->id,
            'provider_id' => $provider->id,
            'name' => 'Bot Privado Tenant A',
            'status' => 'connected',
            'created_by' => $this->userA->id,
        ]);
        $integrationA->setCredentials(['bot_token' => 'mock_token_A']);
        $integrationA->save();

        // Tenant B no debe ver la conexión de Tenant A
        $resB = $this->actingAs($this->userB)
            ->getJson('/api/v1/integrations/connections', [
                'X-Tenant-ID' => $this->tenantB->id,
            ]);

        $resB->assertOk();
        $this->assertCount(0, $resB->json('data'));

        // Tenant A sí debe ver su conexión
        $resA = $this->actingAs($this->userA)
            ->getJson('/api/v1/integrations/connections', [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $resA->assertOk();
        $this->assertCount(1, $resA->json('data'));
        $this->assertEquals('Bot Privado Tenant A', $resA->json('data.0.name'));
    }

    public function test_can_test_telegram_connection(): void
    {
        $provider = IntegrationProvider::where('code', 'telegram_bot')->firstOrFail();

        $integration = new TenantIntegration([
            'tenant_id' => $this->tenantA->id,
            'provider_id' => $provider->id,
            'name' => 'Bot Test',
            'status' => 'connected',
            'created_by' => $this->userA->id,
        ]);
        $integration->setCredentials(['bot_token' => 'mock_token_123']);
        $integration->save();

        $res = $this->actingAs($this->userA)
            ->postJson("/api/v1/integrations/connections/{$integration->id}/test", [], [
                'X-Tenant-ID' => $this->tenantA->id,
            ]);

        $res->assertOk()
            ->assertJsonPath('data.success', true)
            ->assertJsonPath('data.details.username', 'XpertsCrmDemoBot');
    }

    public function test_can_process_telegram_webhook_with_valid_secret(): void
    {
        Config::set('services.webhooks.telegram_secret', 'secret_telegram_key_123');

        $body = json_encode([
            'update_id' => 987654321,
            'message' => [
                'message_id' => 101,
                'from' => [
                    'id' => 456789,
                    'is_bot' => false,
                    'first_name' => 'Carlos',
                    'username' => 'carlos_gt',
                ],
                'chat' => [
                    'id' => 456789,
                    'type' => 'private',
                ],
                'date' => time(),
                'text' => 'Hola, deseo cotizar software para mi empresa',
            ],
        ]);

        $res = $this->call('POST', '/api/v1/integrations/webhooks/telegram_bot', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN' => 'secret_telegram_key_123',
        ], $body);

        $res->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('result.status', 'processed')
            ->assertJsonPath('result.chat_id', 456789)
            ->assertJsonPath('result.sender.username', 'carlos_gt');
    }

    public function test_rejects_telegram_webhook_with_invalid_secret(): void
    {
        Config::set('services.webhooks.telegram_secret', 'secret_telegram_key_123');

        $body = json_encode([
            'update_id' => 12345,
            'message' => ['text' => 'test'],
        ]);

        $res = $this->call('POST', '/api/v1/integrations/webhooks/telegram_bot', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN' => 'wrong_secret',
        ], $body);

        $res->assertStatus(401);
    }
}
