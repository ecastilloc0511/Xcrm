<?php

namespace App\Core\Controllers;

use App\Core\Requests\SaveWebWidgetRequest;
use App\Core\Resources\WebWidgetResource;
use App\Core\Services\WebWidgetService;
use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WebWidgetController extends Controller
{
    public function __construct(
        protected WebWidgetService $widgetService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $widgets = $this->widgetService->getTenantWidgets($tenantId);

        return response()->json([
            'success' => true,
            'data' => WebWidgetResource::collection($widgets),
        ]);
    }

    public function store(SaveWebWidgetRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $widget = $this->widgetService->createWidget($tenantId, $request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Widget de chat web creado exitosamente.',
            'data' => new WebWidgetResource($widget),
        ], 201);
    }

    public function show(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $widget = $this->widgetService->getWidget($id, $tenantId);

        return response()->json([
            'success' => true,
            'data' => new WebWidgetResource($widget),
        ]);
    }

    public function update(SaveWebWidgetRequest $request, int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $widget = $this->widgetService->updateWidget($id, $tenantId, $request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Configuración de widget actualizada.',
            'data' => new WebWidgetResource($widget),
        ]);
    }

    public function toggle(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $widget = $this->widgetService->toggleWidget($id, $tenantId);

        return response()->json([
            'success' => true,
            'message' => $widget->is_active ? 'Widget activado.' : 'Widget pausado temporalmente.',
            'data' => new WebWidgetResource($widget),
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $this->widgetService->deleteWidget($id, $tenantId);

        return response()->json([
            'success' => true,
            'message' => 'Widget de chat eliminado exitosamente.',
        ]);
    }

    public function sessions(int $id): JsonResponse
    {
        $tenantId = TenantContext::id();
        $sessions = $this->widgetService->getWidgetSessions($id, $tenantId);

        return response()->json([
            'success' => true,
            'data' => $sessions,
        ]);
    }
}

