<?php

namespace App\Modules\Ai\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Ai\Models\AiConversation;
use App\Modules\Ai\Models\AiMessage;
use App\Modules\Ai\Requests\AiChatRequest;
use App\Modules\Ai\Resources\AiConversationResource;
use App\Modules\Ai\Resources\AiMessageResource;
use App\Modules\Ai\Services\AiAgentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AiController extends Controller
{
    public function __construct(
        protected AiAgentService $aiAgentService
    ) {}

    /**
     * Send prompt to the AI sales copilot.
     */
    public function chat(AiChatRequest $request): JsonResponse
    {
        $tenant = TenantContext::getTenant();

        $result = $this->aiAgentService->chat(
            tenant: $tenant,
            user: $request->user(),
            prompt: $request->prompt,
            conversationId: $request->conversation_id,
            contextType: $request->context_type ?? 'general',
            contextId: $request->context_id
        );

        return response()->json([
            'conversation' => new AiConversationResource($result['conversation']),
            'message' => new AiMessageResource($result['message']),
            'quota' => $result['quota'],
        ], 201);
    }

    /**
     * List AI conversations for the tenant.
     */
    public function conversations(): AnonymousResourceCollection
    {
        $conversations = AiConversation::with('user')
            ->orderByDesc('updated_at')
            ->paginate(25);

        return AiConversationResource::collection($conversations);
    }

    /**
     * Get messages for an AI conversation.
     */
    public function messages(int|string $id): AnonymousResourceCollection
    {
        $conversation = AiConversation::findOrFail($id);

        $messages = AiMessage::where('conversation_id', $conversation->id)
            ->orderBy('created_at', 'asc')
            ->get();

        return AiMessageResource::collection($messages);
    }

    /**
     * Get current AI token quota and usage statistics.
     */
    public function usage(): JsonResponse
    {
        $tenant = TenantContext::getTenant();
        $quota = $this->aiAgentService->getOrCreateQuota($tenant);

        return response()->json([
            'data' => [
                'monthly_token_limit' => $quota->monthly_token_limit,
                'tokens_used_this_month' => $quota->tokens_used_this_month,
                'tokens_remaining' => max(0, $quota->monthly_token_limit - $quota->tokens_used_this_month),
                'usage_percentage' => round(($quota->tokens_used_this_month / max(1, $quota->monthly_token_limit)) * 100, 2),
                'reset_date' => $quota->reset_date->toISOString(),
            ],
        ]);
    }
}

