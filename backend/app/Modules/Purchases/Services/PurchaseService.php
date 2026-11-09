<?php

namespace App\Modules\Purchases\Services;

use App\Core\Models\Branch;
use App\Modules\Inventory\Models\Product;
use App\Modules\Inventory\Services\InventoryService;
use App\Modules\Purchases\Models\PurchaseOrder;
use App\Modules\Purchases\Models\PurchaseOrderItem;
use App\Modules\Purchases\Models\Supplier;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PurchaseService
{
    public const IVA_RATE = 0.12;

    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    public function listSuppliers(string $tenantId, ?string $search = null): Collection
    {
        $query = Supplier::where('tenant_id', $tenantId)->where('status', 'active');

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('code', 'like', "%{$search}%")
                    ->orWhere('tax_id', 'like', "%{$search}%");
            });
        }

        return $query->orderBy('name')->get();
    }

    public function createSupplier(string $tenantId, array $data): Supplier
    {
        $code = $data['code'] ?? null;
        if (empty($code)) {
            $count = Supplier::where('tenant_id', $tenantId)->count() + 1;
            $code = sprintf('PROV-%04d', $count);
        }

        return Supplier::create([
            'tenant_id' => $tenantId,
            'code' => $code,
            'name' => $data['name'],
            'tax_id' => $data['tax_id'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'address' => $data['address'] ?? null,
            'credit_days' => $data['credit_days'] ?? 0,
            'status' => 'active',
            'notes' => $data['notes'] ?? null,
        ]);
    }

    public function listOrders(
        string $tenantId,
        ?string $branchId = null,
        ?string $status = null,
        ?string $supplierId = null
    ): Collection {
        $query = PurchaseOrder::where('tenant_id', $tenantId)
            ->with(['supplier', 'branch', 'user', 'items.product']);

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }

        if ($status) {
            $query->where('status', $status);
        }

        if ($supplierId) {
            $query->where('supplier_id', $supplierId);
        }

        return $query->orderBy('ordered_at', 'desc')->get();
    }

    public function createOrder(
        string $tenantId,
        string $branchId,
        string $supplierId,
        int $userId,
        array $items,
        array $data = []
    ): PurchaseOrder {
        return DB::transaction(function () use ($tenantId, $branchId, $supplierId, $userId, $items, $data) {
            $branch = Branch::where('tenant_id', $tenantId)->where('id', $branchId)->firstOrFail();
            $supplier = Supplier::where('tenant_id', $tenantId)->where('id', $supplierId)->firstOrFail();

            $orderNumber = $this->generateOrderNumber($tenantId);

            $order = PurchaseOrder::create([
                'tenant_id' => $tenantId,
                'branch_id' => $branch->id,
                'supplier_id' => $supplier->id,
                'user_id' => $userId,
                'order_number' => $orderNumber,
                'status' => 'draft',
                'payment_terms' => $data['payment_terms'] ?? 'cash',
                'subtotal' => 0.0000,
                'tax_amount' => 0.0000,
                'total_amount' => 0.0000,
                'ordered_at' => Carbon::now(),
                'notes' => $data['notes'] ?? null,
            ]);

            $subtotalSum = 0.0;

            foreach ($items as $itemData) {
                $product = Product::where('tenant_id', $tenantId)->where('id', $itemData['product_id'])->firstOrFail();
                $quantity = (float) $itemData['quantity'];
                $unitCost = (float) ($itemData['unit_cost'] ?? $product->cost_price);
                $subtotal = round($quantity * $unitCost, 4);

                PurchaseOrderItem::create([
                    'tenant_id' => $tenantId,
                    'purchase_order_id' => $order->id,
                    'product_id' => $product->id,
                    'quantity' => $quantity,
                    'unit_cost' => $unitCost,
                    'subtotal' => $subtotal,
                ]);

                $subtotalSum += $subtotal;
            }

            $taxAmount = round($subtotalSum * self::IVA_RATE, 4);
            $totalAmount = round($subtotalSum + $taxAmount, 4);

            $order->update([
                'subtotal' => $subtotalSum,
                'tax_amount' => $taxAmount,
                'total_amount' => $totalAmount,
            ]);

            return $order->fresh(['supplier', 'branch', 'user', 'items.product']);
        });
    }

    public function approveOrder(string $tenantId, int $orderId): PurchaseOrder
    {
        $order = PurchaseOrder::where('tenant_id', $tenantId)->where('id', $orderId)->firstOrFail();

        if ($order->status !== 'draft') {
            throw ValidationException::withMessages([
                'order' => ['Solo se pueden aprobar órdenes en estado borrador.'],
            ]);
        }

        $order->update(['status' => 'approved']);

        return $order->fresh(['supplier', 'branch', 'user', 'items.product']);
    }

    public function receiveOrder(
        string $tenantId,
        int $orderId,
        ?string $supplierInvoiceNumber = null
    ): PurchaseOrder {
        return DB::transaction(function () use ($tenantId, $orderId, $supplierInvoiceNumber) {
            $order = PurchaseOrder::where('tenant_id', $tenantId)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->with(['items.product', 'branch', 'user', 'supplier'])
                ->firstOrFail();

            if (in_array($order->status, ['received', 'cancelled'])) {
                throw ValidationException::withMessages([
                    'order' => ['La orden de compra ya fue recibida o cancelada previamente.'],
                ]);
            }

            // Ingresar cada ítem al inventario
            foreach ($order->items as $item) {
                $product = $item->product;

                if ($product && $product->type === 'product') {
                    $this->inventoryService->recordMovement(
                        product: $product,
                        branch: $order->branch,
                        type: 'entry',
                        quantity: (float) $item->quantity,
                        unitCost: (float) $item->unit_cost,
                        referenceType: 'purchase_order',
                        referenceId: $order->id,
                        notes: "Recepción de compra OC #{$order->order_number} de proveedor {$order->supplier->name}",
                        user: $order->user
                    );

                    // Actualizar costo unitario del producto si es superior a cero
                    if ((float) $item->unit_cost > 0) {
                        $product->update(['cost_price' => $item->unit_cost]);
                    }
                }
            }

            $order->update([
                'status' => 'received',
                'received_at' => Carbon::now(),
                'supplier_invoice_number' => $supplierInvoiceNumber ?? $order->supplier_invoice_number,
            ]);

            return $order->fresh(['supplier', 'branch', 'user', 'items.product']);
        });
    }

    private function generateOrderNumber(string $tenantId): string
    {
        $datePrefix = Carbon::now()->format('Ym');
        $count = PurchaseOrder::where('tenant_id', $tenantId)
            ->whereDate('created_at', Carbon::today())
            ->count() + 1;

        return sprintf('OC-%s-%04d', $datePrefix, $count);
    }
}
