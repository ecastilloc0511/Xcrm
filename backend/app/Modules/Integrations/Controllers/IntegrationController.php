<?php

namespace App\Modules\Integrations\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Integrations\Requests\ConnectProviderRequest;
use App\Modules\Integrations\Resources\IntegrationProviderResource;
use App\Modules\Integrations\Resources\TenantIntegrationResource;
use App\Modules\Integrations\Services\IntegrationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class IntegrationController extends Controller
{
    public function __construct(
        protected IntegrationService $integrationService
    ) {}

    public function providers(Request $request): JsonResponse
    {
        $category = $request->query('category');
        $providers = $this->integrationService->getProviders($category);

        return response()->json([
            'data' => IntegrationProviderResource::collection($providers),
        ]);
    }

    public function connections(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $connections = $this->integrationService->getTenantConnections($tenantId);

        return response()->json([
            'data' => TenantIntegrationResource::collection($connections),
        ]);
    }

    public function connect(ConnectProviderRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $userId = $request->user()->id;

        $integration = $this->integrationService->connectProvider(
            $tenantId,
            (int) $request->validated('provider_id'),
            $request->validated('credentials'),
            $request->validated('name'),
            $userId
        );

        return response()->json([
            'message' => 'Integración conectada y validada exitosamente.',
            'data' => new TenantIntegrationResource($integration),
        ], 201);
    }

    public function test(Request $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $result = $this->integrationService->testConnection($tenantId, $id);

        return response()->json([
            'data' => $result,
        ]);
    }

    public function disconnect(Request $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $this->integrationService->disconnect($tenantId, $id);

        return response()->json([
            'message' => 'Integración desconectada exitosamente.',
        ]);
    }

    public function webhook(Request $request, string $provider): JsonResponse
    {
        abort_if(strlen($request->getContent()) > 262144, 413);
        abort_unless($request->isJson(), 415);
        $signature = $request->header('X-Telegram-Bot-Api-Secret-Token')
            ?? $request->header('X-Hub-Signature-256')
            ?? $request->header('X-Signature');
        $result = $this->integrationService->processWebhook($provider, $request->getContent(), $signature);

        return response()->json([
            'success' => true,
            'result' => $result,
        ]);
    }
}
