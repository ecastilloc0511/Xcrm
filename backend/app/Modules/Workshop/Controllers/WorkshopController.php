<?php

namespace App\Modules\Workshop\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Workshop\Models\WorkshopOrder;
use App\Modules\Workshop\Requests\AddWorkshopItemsRequest;
use App\Modules\Workshop\Requests\StoreWorkshopAssetRequest;
use App\Modules\Workshop\Requests\StoreWorkshopOrderRequest;
use App\Modules\Workshop\Requests\UpdateWorkshopStatusRequest;
use App\Modules\Workshop\Resources\WorkshopAssetResource;
use App\Modules\Workshop\Resources\WorkshopOrderResource;
use App\Modules\Workshop\Services\WorkshopService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class WorkshopController extends Controller
{
    public function __construct(
        protected WorkshopService $workshopService
    ) {}

    public function indexOrders(Request $request): AnonymousResourceCollection
    {
        $tenantId = TenantContext::id();
        $branchId = $request->input('branch_id');
        $status = $request->input('status');
        $customerId = $request->input('customer_id');

        $orders = $this->workshopService->listOrders($tenantId, $branchId, $status, $customerId);

        return WorkshopOrderResource::collection($orders);
    }

    public function storeAsset(StoreWorkshopAssetRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $data = $request->validated();
        $asset = $this->workshopService->createAsset($tenantId, $data['customer_id'], $data);

        return response()->json([
            'message' => 'Vehículo / Equipo registrado exitosamente.',
            'data' => new WorkshopAssetResource($asset),
        ], 201);
    }

    public function customerAssets(Request $request, string $customerId): AnonymousResourceCollection
    {
        $tenantId = TenantContext::id();
        $assets = $this->workshopService->listCustomerAssets($tenantId, $customerId);

        return WorkshopAssetResource::collection($assets);
    }

    public function storeOrder(StoreWorkshopOrderRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $data = $request->validated();

        $order = $this->workshopService->createOrder(
            $tenantId,
            (string) $data['branch_id'],
            (string) $data['customer_id'],
            (int) $data['asset_id'],
            isset($data['technician_id']) ? (int) $data['technician_id'] : null,
            $data
        );

        return response()->json([
            'message' => "Orden de Trabajo #{$order->order_number} creada en recepción.",
            'data' => new WorkshopOrderResource($order),
        ], 201);
    }

    public function showOrder(Request $request, int $orderId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $order = WorkshopOrder::where('tenant_id', $tenantId)
            ->where('id', $orderId)
            ->with(['asset', 'customer', 'technician', 'branch', 'items.product'])
            ->firstOrFail();

        return response()->json([
            'data' => new WorkshopOrderResource($order),
        ]);
    }

    public function addItems(AddWorkshopItemsRequest $request, int $orderId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $order = $this->workshopService->addItems($tenantId, $orderId, $request->validated()['items']);

        return response()->json([
            'message' => 'Mano de obra y repuestos agregados a la orden de servicio.',
            'data' => new WorkshopOrderResource($order),
        ]);
    }

    public function updateStatus(UpdateWorkshopStatusRequest $request, int $orderId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $data = $request->validated();

        $order = $this->workshopService->updateStatus(
            $tenantId,
            $orderId,
            $data['status'],
            $data['diagnostic'] ?? null,
            $data['internal_notes'] ?? null
        );

        return response()->json([
            'message' => "Estado de la orden actualizado a {$order->status}.",
            'data' => new WorkshopOrderResource($order),
        ]);
    }
}

