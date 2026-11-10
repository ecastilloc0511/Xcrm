<?php

namespace App\Modules\Purchases\Controllers;

use App\Core\TenantContext;
use App\Http\Controllers\Controller;
use App\Modules\Purchases\Models\PurchaseOrder;
use App\Modules\Purchases\Requests\ReceivePurchaseOrderRequest;
use App\Modules\Purchases\Requests\StorePurchaseOrderRequest;
use App\Modules\Purchases\Requests\StoreSupplierRequest;
use App\Modules\Purchases\Resources\PurchaseOrderResource;
use App\Modules\Purchases\Resources\SupplierResource;
use App\Modules\Purchases\Services\PurchaseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PurchaseController extends Controller
{
    public function __construct(
        protected PurchaseService $purchaseService
    ) {}

    public function indexSuppliers(Request $request): AnonymousResourceCollection
    {
        $tenantId = TenantContext::id();
        $suppliers = $this->purchaseService->listSuppliers($tenantId, $request->input('search'));

        return SupplierResource::collection($suppliers);
    }

    public function storeSupplier(StoreSupplierRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $supplier = $this->purchaseService->createSupplier($tenantId, $request->validated());

        return response()->json([
            'message' => 'Proveedor registrado exitosamente.',
            'data' => new SupplierResource($supplier),
        ], 201);
    }

    public function indexOrders(Request $request): AnonymousResourceCollection
    {
        $tenantId = TenantContext::id();
        $branchId = $request->input('branch_id');
        $status = $request->input('status');
        $supplierId = $request->input('supplier_id');

        $orders = $this->purchaseService->listOrders($tenantId, $branchId, $status, $supplierId);

        return PurchaseOrderResource::collection($orders);
    }

    public function storeOrder(StorePurchaseOrderRequest $request): JsonResponse
    {
        $tenantId = TenantContext::id();
        $data = $request->validated();

        $order = $this->purchaseService->createOrder(
            $tenantId,
            (string) $data['branch_id'],
            (string) $data['supplier_id'],
            (int) $request->user()->id,
            $data['items'],
            $data
        );

        return response()->json([
            'message' => "Orden de compra #{$order->order_number} generada en borrador.",
            'data' => new PurchaseOrderResource($order),
        ], 201);
    }

    public function showOrder(Request $request, int $orderId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $order = PurchaseOrder::where('tenant_id', $tenantId)
            ->where('id', $orderId)
            ->with(['supplier', 'branch', 'user', 'items.product'])
            ->firstOrFail();

        return response()->json([
            'data' => new PurchaseOrderResource($order),
        ]);
    }

    public function approveOrder(Request $request, int $orderId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $order = $this->purchaseService->approveOrder($tenantId, $orderId);

        return response()->json([
            'message' => "Orden de compra #{$order->order_number} aprobada.",
            'data' => new PurchaseOrderResource($order),
        ]);
    }

    public function receiveOrder(ReceivePurchaseOrderRequest $request, int $orderId): JsonResponse
    {
        $tenantId = TenantContext::id();
        $order = $this->purchaseService->receiveOrder(
            $tenantId,
            $orderId,
            $request->input('supplier_invoice_number')
        );

        return response()->json([
            'message' => "Mercadería recibida en almacén. Stock de productos actualizado exitosamente.",
            'data' => new PurchaseOrderResource($order),
        ]);
    }
}

