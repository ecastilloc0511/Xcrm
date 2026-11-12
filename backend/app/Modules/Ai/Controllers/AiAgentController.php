<?php

namespace App\Modules\Ai\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Ai\Models\AiAgent;
use App\Modules\Ai\Models\AiAgentKnowledgeItem;
use App\Modules\Ai\Models\AiAgentPromptVersion;
use App\Modules\Ai\Models\AiAgentUsageLog;
use App\Modules\Ai\Services\AiOrchestratorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiAgentController extends Controller
{
    public function __construct(
        protected AiOrchestratorService $orchestratorService
    ) {}

    /**
     * List all AI agents for tenant.
     */
    public function index(Request $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();
        $agents = $this->orchestratorService->getAgents($tenant->id);

        if ($agents->isEmpty()) {
            $defaultAgent = $this->orchestratorService->getOrCreateDefaultAgent($tenant);
            $agents = collect([$defaultAgent]);
        }

        return response()->json([
            'success' => true,
            'data' => $agents,
        ]);
    }

    /**
     * Create a new AI Agent.
     */
    public function store(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();

        $validated = $request->validate([
            'name' => 'required|string|max:120',
            'description' => 'nullable|string|max:500',
            'provider' => 'nullable|string|in:openai,gemini,anthropic,custom',
            'model' => 'nullable|string|max:60',
            'language' => 'nullable|string|max:20',
            'communication_style' => 'nullable|string|in:formal,amigable,conciso,comercial',
            'temperature' => 'nullable|numeric|min:0|max:1',
            'max_tokens' => 'nullable|integer|min:100|max:4000',
            'welcome_message' => 'nullable|string|max:1000',
            'error_message' => 'nullable|string|max:1000',
            'allowed_tools' => 'nullable|array',
            'channels' => 'nullable|array',
            'is_active' => 'nullable|boolean',
            'is_default' => 'nullable|boolean',
            'system_prompt' => 'required|string|min:10',
        ]);

        $agent = $this->orchestratorService->createAgent($tenantId, $validated);

        return response()->json([
            'success' => true,
            'message' => 'Agente de Inteligencia Artificial creado exitosamente.',
            'data' => $agent,
        ], 201);
    }

    /**
     * Get details of an AI Agent.
     */
    public function show(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();

        $agent = AiAgent::where('tenant_id', $tenantId)
            ->where('id', $id)
            ->with(['latestPrompt', 'publishedPrompt', 'promptVersions', 'knowledgeItems'])
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $agent,
        ]);
    }

    /**
     * Update an AI Agent.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:120',
            'description' => 'nullable|string|max:500',
            'provider' => 'nullable|string|in:openai,gemini,anthropic,custom',
            'model' => 'nullable|string|max:60',
            'language' => 'nullable|string|max:20',
            'communication_style' => 'nullable|string|in:formal,amigable,conciso,comercial',
            'temperature' => 'nullable|numeric|min:0|max:1',
            'max_tokens' => 'nullable|integer|min:100|max:4000',
            'welcome_message' => 'nullable|string|max:1000',
            'error_message' => 'nullable|string|max:1000',
            'allowed_tools' => 'nullable|array',
            'channels' => 'nullable|array',
            'is_active' => 'nullable|boolean',
            'is_default' => 'nullable|boolean',
        ]);

        $agent = $this->orchestratorService->updateAgent($tenantId, $id, $validated);

        return response()->json([
            'success' => true,
            'message' => 'Agente actualizado exitosamente.',
            'data' => $agent,
        ]);
    }

    /**
     * Delete an AI Agent.
     */
    public function destroy(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $this->orchestratorService->deleteAgent($tenantId, $id);

        return response()->json([
            'success' => true,
            'message' => 'Agente eliminado exitosamente.',
        ]);
    }

    /**
     * List prompt versions for an agent.
     */
    public function getPrompts(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();

        $prompts = AiAgentPromptVersion::where('tenant_id', $tenantId)
            ->where('agent_id', $id)
            ->orderBy('version', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $prompts,
        ]);
    }

    /**
     * Publish a new prompt version.
     */
    public function publishPrompt(Request $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();

        $validated = $request->validate([
            'system_prompt' => 'required|string|min:10',
            'change_summary' => 'nullable|string|max:255',
        ]);

        $version = $this->orchestratorService->publishPromptVersion(
            $tenantId,
            $id,
            $validated['system_prompt'],
            $validated['change_summary'] ?? null
        );

        return response()->json([
            'success' => true,
            'message' => 'Nueva versión del prompt publicada correctamente.',
            'data' => $version,
        ], 201);
    }

    /**
     * Restore a previous prompt version.
     */
    public function restorePrompt(int $id, int $version): JsonResponse
    {
        $tenantId = TenantContext::id();

        $restored = $this->orchestratorService->restorePromptVersion($tenantId, $id, $version);

        return response()->json([
            'success' => true,
            'message' => "Prompt restaurado exitosamente a la versión {$version}.",
            'data' => $restored,
        ]);
    }

    /**
     * List knowledge items.
     */
    public function getKnowledge(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();

        $items = AiAgentKnowledgeItem::where('tenant_id', $tenantId)
            ->where('agent_id', $id)
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $items,
        ]);
    }

    /**
     * Create a knowledge item.
     */
    public function storeKnowledge(Request $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();

        $validated = $request->validate([
            'title' => 'required|string|max:150',
            'type' => 'nullable|string|in:faq,document,policy,product_info',
            'content' => 'required|string|min:5',
            'tags' => 'nullable|array',
            'is_active' => 'nullable|boolean',
        ]);

        $item = AiAgentKnowledgeItem::create([
            'agent_id' => $id,
            'tenant_id' => $tenantId,
            'title' => $validated['title'],
            'type' => $validated['type'] ?? 'faq',
            'content' => $validated['content'],
            'tags' => $validated['tags'] ?? [],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Artículo de conocimiento añadido.',
            'data' => $item,
        ], 201);
    }

    /**
     * Delete a knowledge item.
     */
    public function destroyKnowledge(int $id, int $itemId): JsonResponse
    {
        $tenantId = TenantContext::id();

        $item = AiAgentKnowledgeItem::where('tenant_id', $tenantId)
            ->where('agent_id', $id)
            ->where('id', $itemId)
            ->firstOrFail();

        $item->delete();

        return response()->json([
            'success' => true,
            'message' => 'Artículo de conocimiento eliminado.',
        ]);
    }

    /**
     * Interactive Playground Chat.
     */
    public function testChat(Request $request, int $id): JsonResponse
    {
        $tenant = TenantContext::getTenant();

        $validated = $request->validate([
            'message' => 'required|string|min:1|max:2000',
            'history' => 'nullable|array',
        ]);

        $result = $this->orchestratorService->executePlaygroundChat(
            $tenant,
            $id,
            $validated['message'],
            $validated['history'] ?? []
        );

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    /**
     * Get usage metrics and logs.
     */
    public function getUsage(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();

        $logs = AiAgentUsageLog::where('tenant_id', $tenantId)
            ->where('agent_id', $id)
            ->orderBy('id', 'desc')
            ->limit(25)
            ->get();

        $stats = [
            'total_requests' => AiAgentUsageLog::where('tenant_id', $tenantId)->where('agent_id', $id)->count(),
            'total_tokens' => (int) AiAgentUsageLog::where('tenant_id', $tenantId)->where('agent_id', $id)->sum('total_tokens'),
            'estimated_cost' => (float) AiAgentUsageLog::where('tenant_id', $tenantId)->where('agent_id', $id)->sum('cost_estimated'),
            'avg_response_time_ms' => (int) round(AiAgentUsageLog::where('tenant_id', $tenantId)->where('agent_id', $id)->avg('response_time_ms') ?? 0),
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'stats' => $stats,
                'logs' => $logs,
            ],
        ]);
    }
}
