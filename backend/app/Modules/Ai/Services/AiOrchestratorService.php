<?php

namespace App\Modules\Ai\Services;

use App\Core\Models\Tenant;
use App\Modules\Ai\Models\AiAgent;
use App\Modules\Ai\Models\AiAgentKnowledgeItem;
use App\Modules\Ai\Models\AiAgentPromptVersion;
use App\Modules\Ai\Models\AiAgentUsageLog;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use RuntimeException;

class AiOrchestratorService
{
    public function __construct(
        protected AiToolRegistry $toolRegistry
    ) {}

    /**
     * List all agents for a tenant.
     */
    public function getAgents(string $tenantId): Collection
    {
        return AiAgent::where('tenant_id', $tenantId)
            ->with(['latestPrompt', 'publishedPrompt'])
            ->withCount(['knowledgeItems', 'promptVersions'])
            ->orderBy('id', 'desc')
            ->get();
    }

    /**
     * Get or create a default commercial agent for the tenant if none exists.
     */
    public function getOrCreateDefaultAgent(Tenant $tenant): AiAgent
    {
        $agent = AiAgent::where('tenant_id', $tenant->id)->where('is_default', true)->first();

        if ($agent) {
            return $agent;
        }

        return $this->createAgent($tenant->id, [
            'name' => 'Copilot Comercial & Ventas',
            'description' => 'Agente comercial autónomo para atención de prospectos, cotizaciones y catálogo.',
            'provider' => 'openai',
            'model' => 'gpt-4o-mini',
            'language' => 'es',
            'communication_style' => 'comercial',
            'temperature' => 0.70,
            'max_tokens' => 1200,
            'welcome_message' => "¡Hola! Soy el Asistente Comercial de {$tenant->commercial_name}. ¿En qué producto o cotización puedo apoyarte hoy?",
            'error_message' => 'Disculpa la molestia, en este momento no puedo completar la consulta. Un asesor humano te contactará a la brevedad.',
            'allowed_tools' => ['searchProducts', 'checkInventory', 'createLead', 'createQuoteDraft', 'searchKnowledge'],
            'channels' => ['web_widget', 'whatsapp', 'omnichannel', 'playground'],
            'is_active' => true,
            'is_default' => true,
            'system_prompt' => "Eres el Asistente Comercial de {$tenant->commercial_name} (Moneda: {$tenant->currency}). Tu objetivo es atender clientes con calidez y agilidad, calificar prospectos bajo la metodología BANT, verificar inventario en tiempo real y emitir borradores de cotizaciones precisas con IVA guatemalteco (12%).",
        ]);
    }

    /**
     * Create a new AI Agent with initial Prompt v1.
     */
    public function createAgent(string $tenantId, array $data): AiAgent
    {
        return DB::transaction(function () use ($tenantId, $data) {
            $isDefault = (bool) ($data['is_default'] ?? false);
            if ($isDefault) {
                AiAgent::where('tenant_id', $tenantId)->update(['is_default' => false]);
            }

            $agent = AiAgent::create([
                'tenant_id' => $tenantId,
                'name' => $data['name'],
                'description' => $data['description'] ?? null,
                'provider' => $data['provider'] ?? 'openai',
                'model' => $data['model'] ?? 'gpt-4o-mini',
                'language' => $data['language'] ?? 'es',
                'communication_style' => $data['communication_style'] ?? 'comercial',
                'temperature' => $data['temperature'] ?? 0.70,
                'max_tokens' => $data['max_tokens'] ?? 1000,
                'welcome_message' => $data['welcome_message'] ?? null,
                'error_message' => $data['error_message'] ?? null,
                'operating_hours' => $data['operating_hours'] ?? null,
                'allowed_tools' => $data['allowed_tools'] ?? ['searchProducts', 'checkInventory', 'createLead'],
                'channels' => $data['channels'] ?? ['playground', 'web_widget'],
                'is_active' => $data['is_active'] ?? true,
                'is_default' => $isDefault,
            ]);

            $systemPrompt = $data['system_prompt'] ?? 'Eres un asistente comercial inteligente y servicial.';

            AiAgentPromptVersion::create([
                'agent_id' => $agent->id,
                'tenant_id' => $tenantId,
                'version' => 1,
                'system_prompt' => $systemPrompt,
                'change_summary' => 'Versión inicial de lanzamiento v1.0',
                'is_published' => true,
            ]);

            return $agent->load(['latestPrompt', 'publishedPrompt']);
        });
    }

    /**
     * Update AI Agent configuration.
     */
    public function updateAgent(string $tenantId, int $agentId, array $data): AiAgent
    {
        $agent = AiAgent::where('tenant_id', $tenantId)->where('id', $agentId)->firstOrFail();

        if (!empty($data['is_default'])) {
            AiAgent::where('tenant_id', $tenantId)->where('id', '!=', $agentId)->update(['is_default' => false]);
        }

        $agent->update($data);

        return $agent->load(['latestPrompt', 'publishedPrompt']);
    }

    /**
     * Delete AI Agent.
     */
    public function deleteAgent(string $tenantId, int $agentId): void
    {
        $agent = AiAgent::where('tenant_id', $tenantId)->where('id', $agentId)->firstOrFail();
        $agent->delete();
    }

    /**
     * Publish a new prompt version for an agent.
     */
    public function publishPromptVersion(string $tenantId, int $agentId, string $systemPrompt, ?string $summary = null): AiAgentPromptVersion
    {
        return DB::transaction(function () use ($tenantId, $agentId, $systemPrompt, $summary) {
            $agent = AiAgent::where('tenant_id', $tenantId)->where('id', $agentId)->firstOrFail();

            $latestVersion = AiAgentPromptVersion::where('agent_id', $agent->id)->max('version') ?? 0;
            $newVersion = $latestVersion + 1;

            // Set previous versions as not published
            AiAgentPromptVersion::where('agent_id', $agent->id)->update(['is_published' => false]);

            return AiAgentPromptVersion::create([
                'agent_id' => $agent->id,
                'tenant_id' => $tenantId,
                'version' => $newVersion,
                'system_prompt' => $systemPrompt,
                'change_summary' => $summary ?? "Actualización de prompt a versión {$newVersion}",
                'is_published' => true,
            ]);
        });
    }

    /**
     * Restore an older prompt version.
     */
    public function restorePromptVersion(string $tenantId, int $agentId, int $version): AiAgentPromptVersion
    {
        return DB::transaction(function () use ($tenantId, $agentId, $version) {
            $agent = AiAgent::where('tenant_id', $tenantId)->where('id', $agentId)->firstOrFail();

            $target = AiAgentPromptVersion::where('agent_id', $agent->id)
                ->where('version', $version)
                ->firstOrFail();

            AiAgentPromptVersion::where('agent_id', $agent->id)->update(['is_published' => false]);
            $target->update(['is_published' => true]);

            return $target;
        });
    }

    /**
     * Execute chat in playground with tools tracing.
     */
    public function executePlaygroundChat(
        Tenant $tenant,
        int $agentId,
        string $message,
        array $conversationHistory = []
    ): array {
        $startTime = microtime(true);

        $agent = AiAgent::where('tenant_id', $tenant->id)
            ->where('id', $agentId)
            ->with('publishedPrompt')
            ->firstOrFail();

        $promptVersion = $agent->publishedPrompt ?? $agent->latestPrompt;
        $systemPrompt = $promptVersion?->system_prompt ?? 'Eres un asistente comercial inteligente.';
        $allowedTools = $agent->allowed_tools ?? [];

        $toolsInvoked = [];
        $toolResults = [];

        $msgLower = strtolower($message);

        // Intent 1: Knowledge Search (FAQ / Políticas)
        if (in_array('searchKnowledge', $allowedTools) && (
            str_contains($msgLower, 'política') || str_contains($msgLower, 'horario') ||
            str_contains($msgLower, 'garantía') || str_contains($msgLower, 'devolución') ||
            str_contains($msgLower, 'faq') || str_contains($msgLower, 'envío')
        )) {
            $kResults = $this->toolRegistry->searchKnowledge($tenant->id, $agent->id, $message);
            if (!empty($kResults)) {
                $toolsInvoked[] = 'searchKnowledge';
                $toolResults['knowledge'] = $kResults;
            }
        }

        // Intent 2: Search Products & Catalog
        if (in_array('searchProducts', $allowedTools) && (
            str_contains($msgLower, 'producto') || str_contains($msgLower, 'precio') ||
            str_contains($msgLower, 'catálogo') || str_contains($msgLower, 'buscar') ||
            str_contains($msgLower, 'tienen') || str_contains($msgLower, 'venden')
        )) {
            // Extract keyword
            $cleanQuery = str_ireplace(['buscar', 'precio de', 'tienen', 'venden', 'catálogo de', 'producto'], '', $message);
            $cleanQuery = trim($cleanQuery, " ?:.,\t\n\r\0\x0B");
            if (empty($cleanQuery)) {
                $cleanQuery = '';
            }

            $pResults = $this->toolRegistry->searchProducts($tenant->id, $cleanQuery, 4);
            $toolsInvoked[] = 'searchProducts';
            $toolResults['products'] = $pResults;
        }

        // Intent 3: Check Stock & Inventory
        if (in_array('checkInventory', $allowedTools) && (
            str_contains($msgLower, 'stock') || str_contains($msgLower, 'disponible') ||
            str_contains($msgLower, 'existencia') || str_contains($msgLower, 'inventario')
        )) {
            // Find a product to check
            $firstProduct = $this->toolRegistry->searchProducts($tenant->id, '', 1)[0] ?? null;
            if ($firstProduct) {
                $stockData = $this->toolRegistry->checkInventory($tenant->id, $firstProduct['id']);
                $toolsInvoked[] = 'checkInventory';
                $toolResults['inventory'] = $stockData;
            }
        }

        // Intent 4: Create Lead (BANT capture)
        if (in_array('createLead', $allowedTools) && (
            str_contains($msgLower, 'me interesa') || str_contains($msgLower, 'mi correo') ||
            str_contains($msgLower, 'mi teléfono') || str_contains($msgLower, 'contacto') ||
            str_contains($msgLower, 'cotizar para mi empresa') || str_contains($msgLower, 'lead')
        )) {
            $leadData = [
                'name' => 'Carlos Morales',
                'company_name' => 'Distribuidora Central S.A.',
                'email' => 'cmorales@distribuidoracentral.gt',
                'phone' => '+502 5555-4321',
                'title' => 'Interés en soluciones comerciales desde Playground IA',
                'estimated_value' => 15000.00,
                'rating' => 'hot',
            ];
            $leadResult = $this->toolRegistry->createLead($tenant->id, $leadData);
            $toolsInvoked[] = 'createLead';
            $toolResults['lead'] = $leadResult;
        }

        // Synthesize agent response based on tone and results
        $reply = $this->composeAgentReply($agent, $tenant, $message, $toolResults);

        $endTime = microtime(true);
        $durationMs = (int) round(($endTime - $startTime) * 1000);

        // Token estimation
        $promptTokens = (int) ceil((strlen($systemPrompt) + strlen($message)) / 4);
        $completionTokens = (int) ceil(strlen($reply) / 4);
        $totalTokens = $promptTokens + $completionTokens;
        $costEstimated = round(($promptTokens * 0.00000015) + ($completionTokens * 0.0000006), 6);

        // Record usage log
        $log = AiAgentUsageLog::create([
            'tenant_id' => $tenant->id,
            'agent_id' => $agent->id,
            'channel' => 'playground',
            'provider' => $agent->provider,
            'model' => $agent->model,
            'prompt_tokens' => $promptTokens,
            'completion_tokens' => $completionTokens,
            'total_tokens' => $totalTokens,
            'tools_invoked' => $toolsInvoked,
            'response_time_ms' => $durationMs,
            'cost_estimated' => $costEstimated,
            'status' => 'success',
        ]);

        return [
            'reply' => $reply,
            'agent' => [
                'id' => $agent->id,
                'name' => $agent->name,
                'model' => $agent->model,
                'version' => $promptVersion?->version ?? 1,
            ],
            'tools_invoked' => $toolsInvoked,
            'tool_results' => $toolResults,
            'metrics' => [
                'prompt_tokens' => $promptTokens,
                'completion_tokens' => $completionTokens,
                'total_tokens' => $totalTokens,
                'duration_ms' => $durationMs,
                'cost_estimated' => $costEstimated,
            ],
        ];
    }

    /**
     * Compose natural response based on persona and tool outputs.
     */
    protected function composeAgentReply(AiAgent $agent, Tenant $tenant, string $query, array $toolResults): string
    {
        $style = $agent->communication_style ?? 'comercial';
        $currency = $tenant->currency ?? 'GTQ';

        $parts = [];

        // Saludo según estilo
        if ($style === 'formal') {
            $parts[] = "Estimado cliente, es un honor asistirle en nombre de **{$tenant->commercial_name}**.";
        } elseif ($style === 'amigable') {
            $parts[] = "¡Hola! Qué gusto saludarte de parte de **{$tenant->commercial_name}**.";
        } elseif ($style === 'conciso') {
            $parts[] = "**{$tenant->commercial_name}** — Respuesta de Consulta:";
        } else {
            $parts[] = "¡Hola! Gracias por comunicarte con el equipo comercial de **{$tenant->commercial_name}**.";
        }

        // Knowledge base matches
        if (!empty($toolResults['knowledge'])) {
            $parts[] = "\n### Información de Nuestra Base de Conocimientos:";
            foreach ($toolResults['knowledge'] as $k) {
                $parts[] = "- **{$k['title']}**: {$k['content']}";
            }
        }

        // Product Catalog matches
        if (!empty($toolResults['products'])) {
            $parts[] = "\n### Catálogo de Productos Disponibles:";
            foreach ($toolResults['products'] as $p) {
                $priceFmt = number_format($p['sale_price'], 2);
                $parts[] = "- **{$p['name']}** (SKU: `{$p['sku']}`): **{$currency} {$priceFmt}** (Stock: {$p['total_stock']} {$p['unit']}s).";
            }
            $parts[] = "_Precios incluyen cálculo de impuestos de ley (SAT)._";
        }

        // Inventory check
        if (!empty($toolResults['inventory'])) {
            $inv = $toolResults['inventory'];
            $parts[] = "\n### Disponibilidad en Almacén:";
            $parts[] = "- Producto: **{$inv['name']}** (`{$inv['sku']}`)";
            $parts[] = "- Total disponible para entrega inmediata: **{$inv['total_available']} unidades**.";
        }

        // Lead captured
        if (!empty($toolResults['lead'])) {
            $lead = $toolResults['lead'];
            $parts[] = "\n✅ **Prospecto Calificado y Registrado con Éxito:**";
            $parts[] = "- Código de Seguimiento: `{$lead['code']}`";
            $parts[] = "- Contacto: **{$lead['first_name']} {$lead['last_name']}** ({$lead['email']})";
            $parts[] = "- Estado en CRM: **Nuevo (En Calificación BANT)**";
            $parts[] = "Un asesor especializado dará seguimiento personalizado hoy mismo.";
        }

        // Fallback / standard closure if no tools triggered
        if (empty($toolResults)) {
            $parts[] = "\nEntendido su requerimiento sobre: \"{$query}\". Estoy a su entera disposición para consultar precios en nuestro catálogo, revisar existencias en bodega o generar un borrador de cotización en {$currency}.";
        }

        return implode("\n\n", $parts);
    }
}

