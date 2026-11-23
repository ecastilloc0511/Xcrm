<?php

namespace Tests\Feature;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Core\Models\TenantUser;
use App\Core\Services\ModuleManager;
use App\Models\User;
use App\Modules\Ai\Models\AiAgent;
use App\Modules\Ai\Models\AiAgentKnowledgeItem;
use App\Modules\Ai\Models\AiAgentPromptVersion;
use App\Modules\Ai\Models\AiAgentUsageLog;
use App\Modules\Crm\Models\Lead;
use App\Modules\Inventory\Models\Product;
use Database\Seeders\ModuleCatalogSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AiAgentOrchestrationTest extends TestCase
{
    use RefreshDatabase;

    protected Tenant $tenant;
    protected Branch $branch;
    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();

        (new ModuleCatalogSeeder())->run();

        $this->tenant = Tenant::create([
            'commercial_name' => 'XPERTS AI Corp',
            'legal_name' => 'XPERTS AI Corporation S.A.',
            'tax_id' => '9876543-2',
            'email' => 'admin@xperts-ai.com',
            'currency' => 'GTQ',
            'slug' => 'xperts-ai',
            'status' => 'active',
            'is_active' => true,
        ]);

        $this->branch = Branch::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Sede Central',
            'code' => 'CENTRAL',
            'is_main' => true,
            'status' => 'active',
        ]);

        $this->user = User::factory()->create([
            'name' => 'Admin AI',
            'email' => 'superadmin@xperts-ai.com',
        ]);

        $this->createAuthorizedMembership([
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->user->id,
            'branch_id' => $this->branch->id,
            'status' => 'active',
        ]);

        // Enable AI_AGENT module for tenant
        app(ModuleManager::class)->activateModule($this->tenant, 'AI_AGENT');
    }

    public function test_can_list_and_auto_provision_default_agent(): void
    {
        Sanctum::actingAs($this->user);

        $response = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->getJson('/api/v1/ai/agents');

        $response->assertStatus(200)
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('ai_agents', [
            'tenant_id' => $this->tenant->id,
            'is_default' => true,
        ]);

        $this->assertDatabaseHas('ai_agent_prompt_versions', [
            'tenant_id' => $this->tenant->id,
            'version' => 1,
            'is_published' => true,
        ]);
    }

    public function test_can_create_custom_ai_agent_with_prompt_v1(): void
    {
        Sanctum::actingAs($this->user);

        $payload = [
            'name' => 'Asistente Soporte Técnico',
            'description' => 'Especializado en resolución de incidentes de hardware y software.',
            'provider' => 'openai',
            'model' => 'gpt-4o-mini',
            'language' => 'es',
            'communication_style' => 'formal',
            'temperature' => 0.50,
            'max_tokens' => 1500,
            'welcome_message' => 'Buen día, estoy listo para asistirle en soporte.',
            'allowed_tools' => ['searchProducts', 'checkInventory', 'searchKnowledge'],
            'channels' => ['web_widget', 'whatsapp'],
            'system_prompt' => 'Eres un ingeniero de soporte técnico certificado. Proporciona soluciones paso a paso.',
        ];

        $response = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson('/api/v1/ai/agents', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.name', 'Asistente Soporte Técnico')
            ->assertJsonPath('data.latest_prompt.version', 1);

        $this->assertDatabaseHas('ai_agents', [
            'tenant_id' => $this->tenant->id,
            'name' => 'Asistente Soporte Técnico',
            'communication_style' => 'formal',
        ]);
    }

    public function test_can_publish_new_prompt_version_and_restore_previous_version(): void
    {
        Sanctum::actingAs($this->user);

        $agent = AiAgent::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Agente BANT Ventas',
            'provider' => 'openai',
            'model' => 'gpt-4o-mini',
            'language' => 'es',
            'communication_style' => 'comercial',
        ]);

        AiAgentPromptVersion::create([
            'agent_id' => $agent->id,
            'tenant_id' => $this->tenant->id,
            'version' => 1,
            'system_prompt' => 'Prompt original versión 1',
            'is_published' => true,
        ]);

        // Publish version 2
        $pubResponse = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson("/api/v1/ai/agents/{$agent->id}/prompts", [
                'system_prompt' => 'Prompt optimizado versión 2 con técnicas de persuasión.',
                'change_summary' => 'Refinamiento de copy comercial',
            ]);

        $pubResponse->assertStatus(201)
            ->assertJsonPath('data.version', 2)
            ->assertJsonPath('data.is_published', true);

        // Verify v1 is now unpublished and v2 is published
        $this->assertDatabaseHas('ai_agent_prompt_versions', [
            'agent_id' => $agent->id,
            'version' => 1,
            'is_published' => false,
        ]);
        $this->assertDatabaseHas('ai_agent_prompt_versions', [
            'agent_id' => $agent->id,
            'version' => 2,
            'is_published' => true,
        ]);

        // Rollback / restore version 1
        $restoreResponse = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson("/api/v1/ai/agents/{$agent->id}/prompts/1/restore");

        $restoreResponse->assertStatus(200)
            ->assertJsonPath('data.version', 1)
            ->assertJsonPath('data.is_published', true);

        $this->assertDatabaseHas('ai_agent_prompt_versions', [
            'agent_id' => $agent->id,
            'version' => 1,
            'is_published' => true,
        ]);
    }

    public function test_can_manage_rag_knowledge_items(): void
    {
        Sanctum::actingAs($this->user);

        $agent = AiAgent::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Agente FAQ',
            'provider' => 'openai',
            'model' => 'gpt-4o-mini',
        ]);

        $itemResponse = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson("/api/v1/ai/agents/{$agent->id}/knowledge", [
                'title' => 'Política de Envíos en Guatemala',
                'type' => 'policy',
                'content' => 'Los envíos al interior de la República toman de 24 a 48 horas hábiles por Cargo Expreso o Guatex.',
                'tags' => ['envíos', 'guatemala', 'tiempos'],
            ]);

        $itemResponse->assertStatus(201)
            ->assertJsonPath('data.title', 'Política de Envíos en Guatemala');

        $this->assertDatabaseHas('ai_agent_knowledge_items', [
            'tenant_id' => $this->tenant->id,
            'agent_id' => $agent->id,
            'title' => 'Política de Envíos en Guatemala',
        ]);

        $listResponse = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->getJson("/api/v1/ai/agents/{$agent->id}/knowledge");

        $listResponse->assertStatus(200)
            ->assertJsonCount(1, 'data');
    }

    public function test_playground_chat_executes_search_products_tool(): void
    {
        Sanctum::actingAs($this->user);

        // Create a product in catalog
        Product::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Servidor Enterprise Dell R740',
            'sku' => 'SRV-DELL-740',
            'type' => 'product',
            'sale_price' => 32500.00,
            'tax_rate' => 12.00,
            'is_active' => true,
        ]);

        $agent = AiAgent::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Agente Ventas Servidores',
            'allowed_tools' => ['searchProducts', 'checkInventory'],
            'communication_style' => 'comercial',
            'is_active' => true,
        ]);

        AiAgentPromptVersion::create([
            'agent_id' => $agent->id,
            'tenant_id' => $this->tenant->id,
            'version' => 1,
            'system_prompt' => 'Eres un especialista en servidores y hardware corporativo.',
            'is_published' => true,
        ]);

        $chatResponse = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson("/api/v1/ai/agents/{$agent->id}/test-chat", [
                'message' => '¿Qué productos tienen en catálogo o precio del servidor Dell?',
            ]);

        $chatResponse->assertStatus(200)
            ->assertJsonPath('data.tools_invoked.0', 'searchProducts')
            ->assertJsonStructure([
                'data' => [
                    'reply',
                    'agent',
                    'tools_invoked',
                    'tool_results' => ['products'],
                    'metrics' => ['prompt_tokens', 'completion_tokens', 'total_tokens', 'duration_ms'],
                ],
            ]);

        $this->assertDatabaseHas('ai_agent_usage_logs', [
            'tenant_id' => $this->tenant->id,
            'agent_id' => $agent->id,
            'channel' => 'playground',
        ]);
    }

    public function test_playground_chat_captures_lead_with_tool(): void
    {
        Sanctum::actingAs($this->user);

        $agent = AiAgent::create([
            'tenant_id' => $this->tenant->id,
            'name' => 'Agente Inbound Lead',
            'allowed_tools' => ['createLead'],
            'is_active' => true,
        ]);

        AiAgentPromptVersion::create([
            'agent_id' => $agent->id,
            'tenant_id' => $this->tenant->id,
            'version' => 1,
            'system_prompt' => 'Captura de prospectos comerciales.',
            'is_published' => true,
        ]);

        $chatResponse = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->postJson("/api/v1/ai/agents/{$agent->id}/test-chat", [
                'message' => 'Me interesa cotizar para mi empresa, mi correo es cmorales@distribuidoracentral.gt',
            ]);

        $chatResponse->assertStatus(200)
            ->assertJsonPath('data.tools_invoked.0', 'createLead');

        $this->assertDatabaseHas('leads', [
            'tenant_id' => $this->tenant->id,
            'email' => 'cmorales@distribuidoracentral.gt',
        ]);
    }

    public function test_tenant_isolation_on_ai_agents(): void
    {
        Sanctum::actingAs($this->user);

        $tenantB = Tenant::create([
            'commercial_name' => 'Tenant Competidor S.A.',
            'legal_name' => 'Competidor Corp S.A.',
            'tax_id' => '1122334-5',
            'email' => 'rival@rival.com',
            'currency' => 'USD',
            'slug' => 'competidor',
            'is_active' => true,
        ]);

        $agentB = AiAgent::create([
            'tenant_id' => $tenantB->id,
            'name' => 'Agente Confidencial B',
            'is_active' => true,
        ]);

        // Attempt to access agentB using Tenant A's session
        $response = $this->withHeaders(['X-Tenant-ID' => $this->tenant->id])
            ->getJson("/api/v1/ai/agents/{$agentB->id}");

        $response->assertStatus(404);
    }
}
