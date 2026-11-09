<?php

namespace App\Modules\Restaurant\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Restaurant\Requests\AddOrderItemsRequest;
use App\Modules\Restaurant\Requests\BillOrderRequest;
use App\Modules\Restaurant\Requests\OpenRestaurantOrderRequest;
use App\Modules\Restaurant\Requests\StoreRestaurantTableRequest;
use App\Modules\Restaurant\Resources\RestaurantOrderResource;
use App\Modules\Restaurant\Resources\RestaurantTableResource;
use App\Modules\Restaurant\Services\RestaurantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class RestaurantController extends Controller
{
    public function __construct(
        protected RestaurantService $restaurantService
    ) {}

    public function indexTables(Request $request): AnonymousResourceCollection
    {
        $tenantId = TenantContext::id();
        $branchId = $request->input('branch_id');
        $area = $request->input('area');

        $tables = $this->restaurantService->listTables($tenantId, $branchId, $area);

        return RestaurantTableResource::collection($tables);
    }

    public function storeTable(StoreRestaurantTableRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $table = $this->restaurantService->createTable($tenantId, $request->validated());

        return response()->json([
            'message' => 'Mesa configurada exitosamente.',
            'data' => new RestaurantTableResource($table),
        ], 201);
    }

    public function openOrder(OpenRestaurantOrderRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $data = $request->validated();

        $order = $this->restaurantService->openOrder(
            $tenantId,
            (string) $data['branch_id'],
            (int) $data['table_id'],
            (int) $request->user()->id,
            (int) ($data['diners_count'] ?? 1),
            isset($data['customer_id']) ? (string) $data['customer_id'] : null,
            $data['notes'] ?? null
        );

        return response()->json([
            'message' => "Mesa abierta con orden #{$order->order_number}.",
            'data' => new RestaurantOrderResource($order),
        ], 201);
    }

    public function addItems(AddOrderItemsRequest $request, int $orderId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $order = $this->restaurantService->addItems($tenantId, $orderId, $request->validated()['items']);

        return response()->json([
            'message' => 'Platos y bebidas agregados a la comanda.',
            'data' => new RestaurantOrderResource($order),
        ]);
    }

    public function updateKitchenStatus(Request $request, int $itemId): JsonResponse
    {
        $request->validate([
            'kitchen_status' => ['required', 'in:pending,cooking,ready,served'],
        ]);

        $tenantId = TenantContext::id();
        $item = $this->restaurantService->updateItemKitchenStatus($tenantId, $itemId, $request->input('kitchen_status'));

        return response()->json([
            'message' => "Estado de cocina actualizado a {$item->kitchen_status}.",
            'data' => [
                'id' => $item->id,
                'kitchen_status' => $item->kitchen_status,
            ],
        ]);
    }

    public function billOrder(BillOrderRequest $request, int $orderId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $data = $request->validated();

        $order = $this->restaurantService->billAndCloseOrder(
            $tenantId,
            $orderId,
            (float) ($data['tip_percentage'] ?? 0.0),
            (float) ($data['custom_tip_amount'] ?? 0.0)
        );

        return response()->json([
            'message' => "Cuenta liquidada exitosamente. Mesa #{$order->table->table_number} disponible.",
            'data' => new RestaurantOrderResource($order),
        ]);
    }
}
