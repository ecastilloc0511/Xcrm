<?php

namespace App\Core\Controllers;

use App\Core\Models\NotificationDispatch;
use App\Core\Requests\PreviewTemplateRequest;
use App\Core\Requests\SaveTemplateOverrideRequest;
use App\Core\Requests\SendTestNotificationRequest;
use App\Core\Resources\NotificationTemplateResource;
use App\Core\Services\TemplateEngineService;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationTemplateController extends Controller
{
    public function __construct(
        protected TemplateEngineService $templateEngine
    ) {}

    public function index(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $channel = $request->query('channel');
        $category = $request->query('category');

        $templates = $this->templateEngine->getTemplatesForTenant($tenantId, $channel, $category);

        return response()->json([
            'success' => true,
            'data' => NotificationTemplateResource::collection($templates),
        ]);
    }

    public function show(Request $request, string $code): JsonResponse
    {
        $tenantId = TenantContext::id();
        $channel = $request->query('channel', 'email');

        $template = $this->templateEngine->getEffectiveTemplate($tenantId, $code, $channel);

        return response()->json([
            'success' => true,
            'data' => new NotificationTemplateResource($template),
        ]);
    }

    public function update(SaveTemplateOverrideRequest $request, string $code): JsonResponse
    {
        $tenantId = TenantContext::id();
        $channel = $request->validated('channel', 'email');

        $template = $this->templateEngine->saveTenantOverride(
            $tenantId,
            $code,
            $request->validated(),
            $channel
        );

        return response()->json([
            'success' => true,
            'message' => 'Plantilla personalizada guardada exitosamente.',
            'data' => new NotificationTemplateResource($template),
        ]);
    }

    public function preview(PreviewTemplateRequest $request, string $code): JsonResponse
    {
        $tenantId = TenantContext::id();
        $channel = $request->validated('channel', 'email');
        $sampleVariables = $request->validated('variables', []);

        $preview = $this->templateEngine->renderPreview(
            $tenantId,
            $code,
            $sampleVariables,
            $channel
        );

        return response()->json([
            'success' => true,
            'data' => $preview,
        ]);
    }

    public function sendTest(SendTestNotificationRequest $request, string $code): JsonResponse
    {
        $tenantId = TenantContext::id();
        $recipient = $request->validated('recipient');
        $channel = $request->validated('channel', 'email');

        $dispatch = $this->templateEngine->sendTest($tenantId, $code, $recipient, $channel);

        return response()->json([
            'success' => true,
            'message' => "Mensaje de prueba enviado exitosamente a {$recipient}.",
            'data' => $dispatch,
        ]);
    }

    public function reset(Request $request, string $code): JsonResponse
    {
        $tenantId = TenantContext::id();
        $channel = $request->input('channel', 'email');

        $deleted = $this->templateEngine->resetToSystemDefault($tenantId, $code, $channel);
        $effective = $this->templateEngine->getEffectiveTemplate($tenantId, $code, $channel);

        return response()->json([
            'success' => true,
            'message' => 'Plantilla restaurada a la versión predeterminada del sistema.',
            'data' => new NotificationTemplateResource($effective),
        ]);
    }

    public function dispatches(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $dispatches = NotificationDispatch::where('tenant_id', $tenantId)
            ->latest()
            ->limit(50)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $dispatches,
        ]);
    }
}

