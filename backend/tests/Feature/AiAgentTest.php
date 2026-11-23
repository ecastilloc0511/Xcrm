<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Ai\Models\AiConversation;
use App\Modules\Ai\Models\AiMessage;
use App\Modules\Ai\Models\AiTenantQuota;
use App\Modules\Crm\Models\Customer;
use Database\Seeders\ModuleCatalogSeeder;
use Database\Seeders\PlanSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AiAgentTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenantA;
    private Tenant $tenantB;
    private User $userA;
    private User $userB;
    private Customer $customerA;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(ModuleCatalogSeeder::class);
        $this->seed(PlanSeeder::class);

        // Tenant A
        $this->tenantA = Tenant::create([
            'slug' => 'empresa-ai-a',
            'commercial_name' => 'Empresa AI A',
            'legal_name' => 'Empresa AI A S.A.',
            'tax_id' => '12121212-1',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        Branch::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'BOD-AI-A',
            'name' => 'Sede AI A',
            'is_main' => true,
        ]);
        $this->userA = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'role_id' => 1,
            'status' => 'active',
        ]);
        $this->customerA = Customer::create([
            'tenant_id' => $this->tenantA->id,
            'code' => 'CLI-AI-A',
            'name' => 'Corporación Telco Guatemala',
            'tax_id' => '99001122-3',
            'phone' => '+50223000000',
            'status' => 'active',
            'credit_limit' => 50000.00,
        ]);

        // Tenant B
        $this->tenantB = Tenant::create([
            'slug' => 'empresa-ai-b',
            'commercial_name' => 'Empresa AI B',
            'legal_name' => 'Empresa AI B S.A.',
            'tax_id' => '34343434-5',
            'status' => 'active',
            'currency' => 'GTQ',
        ]);
        Branch::create([
            'tenant_id' => $this->tenantB->id,
            'code' => 'BOD-AI-B',
            'name' => 'Sede AI B',
            'is_main' => true,
        ]);
        $this->userB = User::factory()->create();
        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenantB->id,
            'user_id' => $this->userB->id,
            'role_id' => 1,
            'status' => 'active',
        ]);

        // Activate AI_AGENT for Tenant A
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantA, 'AI_AGENT');
    }

    public function test_can_chat_with_ai_agent_and_tracks_token_usage(): void
    {
        $response = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->postJson('/api/v1/ai/chat', [
                'prompt' => 'Por favor redactar una propuesta comercial ejecutiva con cálculo de IVA',
                'context_type' => 'customer',
                'context_id' => $this->customerA->id,
            ]);

        $response->assertStatus(201);
        $this->assertNotNull($response->json('conversation.id'));
        $this->assertEquals('assistant', $response->json('message.role'));
        $this->assertStringContainsString('Propuesta Comercial Ejecutiva', $response->json('message.content'));

        // Assert database records
        $this->assertDatabaseHas('ai_conversations', [
            'tenant_id' => $this->tenantA->id,
            'context_type' => 'customer',
            'context_id' => $this->customerA->id,
        ]);

        $this->assertDatabaseHas('ai_messages', [
            'tenant_id' => $this->tenantA->id,
            'role' => 'assistant',
        ]);

        $quota = AiTenantQuota::where('tenant_id', $this->tenantA->id)->first();
        $this->assertNotNull($quota);
        $this->assertGreaterThan(0, $quota->tokens_used_this_month);

        // Check usage endpoint
        $usageResponse = $this->actingAs($this->userA, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantA->id])
            ->getJson('/api/v1/ai/usage');

        $usageResponse->assertStatus(200);
        $this->assertEquals(250000, $usageResponse->json('data.monthly_token_limit'));
        $this->assertGreaterThan(0, $usageResponse->json('data.tokens_used_this_month'));
    }

    public function test_tenant_isolation_zero_leak_on_ai_agent(): void
    {
        // Tenant A creates conversation
        $convA = AiConversation::create([
            'tenant_id' => $this->tenantA->id,
            'user_id' => $this->userA->id,
            'title' => 'Estrategia confidencial de precios A',
            'context_type' => 'general',
            'total_tokens' => 120,
        ]);
        AiMessage::create([
            'tenant_id' => $this->tenantA->id,
            'conversation_id' => $convA->id,
            'role' => 'assistant',
            'content' => 'Fórmula privada de margen bruto Empresa A',
            'tokens' => 45,
        ]);

        // Activate AI_AGENT for Tenant B
        $moduleManager = app(ModuleManager::class);
        $moduleManager->activateModule($this->tenantB, 'AI_AGENT');

        // Tenant B attempts to read Tenant A's messages -> 404 Not Found (Zero-Leak)
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson("/api/v1/ai/conversations/{$convA->id}/messages")
            ->assertStatus(404);

        // Tenant B lists conversations -> receives 0 conversations
        $listB = $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/ai/conversations');

        $listB->assertStatus(200);
        $this->assertCount(0, $listB->json('data'));
    }

    public function test_ai_agent_blocked_when_module_inactive(): void
    {
        // Tenant B has NOT activated AI_AGENT
        $this->actingAs($this->userB, 'sanctum')
            ->withHeaders(['X-Tenant-ID' => $this->tenantB->id])
            ->getJson('/api/v1/ai/conversations')
            ->assertStatus(403)
            ->assertJson([
                'error' => [
                    'code' => 'MODULE_NOT_ACTIVE',
                ],
            ]);
    }
}

