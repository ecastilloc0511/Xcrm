<?php

namespace App\Modules\Restaurant\Services;

use App\Modules\Inventory\Models\Product;
use App\Modules\Inventory\Services\InventoryService;
use App\Modules\Restaurant\Models\RestaurantOrder;
use App\Modules\Restaurant\Models\RestaurantOrderItem;
use App\Modules\Restaurant\Models\RestaurantTable;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RestaurantService
{
    public const IVA_RATE = 0.12;

    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    public function listTables(string $tenantId, ?string $branchId = null, ?string $area = null): Collection
    {
        $query = RestaurantTable::where('tenant_id', $tenantId)
            ->where('is_active', true)
            ->with(['currentOrder.waiter', 'currentOrder.items']);

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }

        if ($area) {
            $query->where('area', $area);
        }

        return $query->orderBy('area')->orderBy('table_number')->get();
    }

    public function createTable(string $tenantId, array $data): RestaurantTable
    {
        return RestaurantTable::create([
            'tenant_id' => $tenantId,
            'branch_id' => $data['branch_id'],
            'area' => $data['area'] ?? 'Salón Principal',
            'table_number' => $data['table_number'],
            'capacity' => $data['capacity'] ?? 4,
            'status' => 'available',
            'is_active' => true,
        ]);
    }

    public function openOrder(
        string $tenantId,
        string $branchId,
        int $tableId,
        int $waiterId,
        int $dinersCount = 1,
        ?string $customerId = null,
        ?string $notes = null
    ): RestaurantOrder {
        return DB::transaction(function () use ($tenantId, $branchId, $tableId, $waiterId, $dinersCount, $customerId, $notes) {
            $table = RestaurantTable::where('tenant_id', $tenantId)
                ->where('id', $tableId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($table->status === 'occupied') {
                throw ValidationException::withMessages([
                    'table_id' => ["La mesa {$table->table_number} ya se encuentra ocupada con una cuenta activa."],
                ]);
            }

            $orderNumber = $this->generateOrderNumber($tenantId);

            $order = RestaurantOrder::create([
                'tenant_id' => $tenantId,
                'branch_id' => $branchId,
                'table_id' => $tableId,
                'customer_id' => $customerId,
                'waiter_id' => $waiterId,
                'order_number' => $orderNumber,
                'diners_count' => $dinersCount,
                'status' => 'open',
                'notes' => $notes,
                'subtotal' => 0.0000,
                'tax_amount' => 0.0000,
                'tip_amount' => 0.0000,
                'total_amount' => 0.0000,
                'opened_at' => Carbon::now(),
            ]);

            $table->update(['status' => 'occupied']);

            return $order->load(['table', 'waiter', 'customer']);
        });
    }

    public function addItems(string $tenantId, int $orderId, array $items): RestaurantOrder
    {
        return DB::transaction(function () use ($tenantId, $orderId, $items) {
            $order = RestaurantOrder::where('tenant_id', $tenantId)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($order->status, ['billed', 'cancelled'])) {
                throw ValidationException::withMessages([
                    'order' => ['No se pueden agregar productos a una orden que ya está facturada o cancelada.'],
                ]);
            }

            foreach ($items as $itemData) {
                $unitPrice = isset($itemData['unit_price']) ? (float) $itemData['unit_price'] : 0.0;
                $productName = $itemData['name'];

                if (!empty($itemData['product_id'])) {
                    $product = Product::where('tenant_id', $tenantId)
                        ->where('id', $itemData['product_id'])
                        ->first();

                    if ($product) {
                        $unitPrice = (float) ($product->sale_price ?? $unitPrice);
                        $productName = $product->name;
                    }
                }

                $quantity = (float) $itemData['quantity'];
                $subtotal = round($quantity * $unitPrice, 4);

                RestaurantOrderItem::create([
                    'tenant_id' => $tenantId,
                    'order_id' => $order->id,
                    'product_id' => $itemData['product_id'] ?? null,
                    'name' => $productName,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                    'kitchen_notes' => $itemData['kitchen_notes'] ?? null,
                    'kitchen_status' => 'pending',
                ]);
            }

            $this->recalculateOrderTotals($order);

            if ($order->status === 'open') {
                $order->update(['status' => 'in_kitchen']);
            }

            return $order->fresh(['items', 'table', 'waiter', 'customer']);
        });
    }

    public function updateItemKitchenStatus(string $tenantId, int $itemId, string $newStatus): RestaurantOrderItem
    {
        $item = RestaurantOrderItem::where('tenant_id', $tenantId)
            ->where('id', $itemId)
            ->firstOrFail();

        $item->update(['kitchen_status' => $newStatus]);

        return $item;
    }

    public function billAndCloseOrder(
        string $tenantId,
        int $orderId,
        float $tipPercentage = 0.0,
        float $customTipAmount = 0.0
    ): RestaurantOrder {
        return DB::transaction(function () use ($tenantId, $orderId, $tipPercentage, $customTipAmount) {
            $order = RestaurantOrder::where('tenant_id', $tenantId)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->with(['items', 'table'])
                ->firstOrFail();

            if (in_array($order->status, ['billed', 'cancelled'])) {
                throw ValidationException::withMessages([
                    'order' => ['La orden ya se encuentra cerrada.'],
                ]);
            }

            $this->recalculateOrderTotals($order);

            $tip = $customTipAmount;
            if ($tipPercentage > 0) {
                $tip = round(((float) $order->subtotal) * ($tipPercentage / 100), 4);
            }

            $finalTotal = round((float) $order->subtotal + (float) $order->tax_amount + $tip, 4);

            $order->update([
                'status' => 'billed',
                'tip_amount' => $tip,
                'total_amount' => $finalTotal,
                'closed_at' => Carbon::now(),
            ]);

            // Descontar inventario de productos vinculados
            foreach ($order->items as $item) {
                if ($item->product_id) {
                    $product = Product::where('tenant_id', $tenantId)->find($item->product_id);
                    if ($product && $product->type === 'product') {
                        $this->inventoryService->recordMovement(
                            product: $product,
                            branch: $order->branch,
                            type: 'sale',
                            quantity: (float) $item->quantity,
                            unitCost: (float) $product->cost_price,
                            referenceType: 'restaurant_order',
                            referenceId: $order->id,
                            notes: "Comanda Restaurante #{$order->order_number} Mesa {$order->table->table_number}",
                            user: $order->waiter
                        );
                    }
                }
            }

            // Liberar la mesa
            $order->table->update(['status' => 'available']);

            return $order->fresh(['items', 'table', 'waiter', 'customer']);
        });
    }

    private function recalculateOrderTotals(RestaurantOrder $order): void
    {
        $items = RestaurantOrderItem::where('order_id', $order->id)->get();
        $subtotal = 0.0;

        foreach ($items as $item) {
            $subtotal += (float) $item->subtotal;
        }

        $tax = round($subtotal * self::IVA_RATE, 4);
        $total = round($subtotal + $tax + (float) $order->tip_amount, 4);

        $order->update([
            'subtotal' => $subtotal,
            'tax_amount' => $tax,
            'total_amount' => $total,
        ]);
    }

    private function generateOrderNumber(string $tenantId): string
    {
        $datePrefix = Carbon::now()->format('Ym');
        $count = RestaurantOrder::where('tenant_id', $tenantId)
            ->whereDate('created_at', Carbon::today())
            ->count() + 1;

        return sprintf('CMD-%s-%04d', $datePrefix, $count);
    }
}
