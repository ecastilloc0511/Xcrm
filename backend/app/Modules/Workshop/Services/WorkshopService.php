<?php

namespace App\Modules\Workshop\Services;

use App\Modules\Crm\Models\Customer;
use App\Modules\Inventory\Models\Product;
use App\Modules\Inventory\Services\InventoryService;
use App\Modules\Workshop\Models\WorkshopAsset;
use App\Modules\Workshop\Models\WorkshopOrder;
use App\Modules\Workshop\Models\WorkshopOrderItem;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WorkshopService
{
    public const IVA_RATE = 0.12;

    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    public function listOrders(
        string $tenantId,
        ?string $branchId = null,
        ?string $status = null,
        ?string $customerId = null
    ): Collection {
        $query = WorkshopOrder::where('tenant_id', $tenantId)
            ->with(['asset', 'customer', 'technician', 'items.product', 'branch']);

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }

        if ($status) {
            $query->where('status', $status);
        }

        if ($customerId) {
            $query->where('customer_id', $customerId);
        }

        return $query->orderBy('created_at', 'desc')->get();
    }

    public function createAsset(string $tenantId, string $customerId, array $data): WorkshopAsset
    {
        $customer = Customer::where('tenant_id', $tenantId)->where('id', $customerId)->firstOrFail();

        return WorkshopAsset::create([
            'tenant_id' => $tenantId,
            'customer_id' => $customer->id,
            'asset_type' => $data['asset_type'] ?? 'vehicle',
            'brand' => $data['brand'],
            'model' => $data['model'],
            'year' => $data['year'] ?? null,
            'identifier' => $data['identifier'],
            'color' => $data['color'] ?? null,
            'notes' => $data['notes'] ?? null,
        ]);
    }

    public function listCustomerAssets(string $tenantId, string $customerId): Collection
    {
        return WorkshopAsset::where('tenant_id', $tenantId)
            ->where('customer_id', $customerId)
            ->orderBy('brand')
            ->orderBy('model')
            ->get();
    }

    public function createOrder(
        string $tenantId,
        string $branchId,
        string $customerId,
        int $assetId,
        ?int $technicianId,
        array $data
    ): WorkshopOrder {
        return DB::transaction(function () use ($tenantId, $branchId, $customerId, $assetId, $technicianId, $data) {
            $asset = WorkshopAsset::where('tenant_id', $tenantId)
                ->where('id', $assetId)
                ->where('customer_id', $customerId)
                ->firstOrFail();

            $orderNumber = $this->generateOrderNumber($tenantId);

            $order = WorkshopOrder::create([
                'tenant_id' => $tenantId,
                'branch_id' => $branchId,
                'customer_id' => $customerId,
                'asset_id' => $asset->id,
                'technician_id' => $technicianId,
                'order_number' => $orderNumber,
                'status' => 'reception',
                'entry_mileage' => $data['entry_mileage'] ?? null,
                'fuel_level' => $data['fuel_level'] ?? null,
                'customer_complaint' => $data['customer_complaint'],
                'diagnostic' => $data['diagnostic'] ?? null,
                'internal_notes' => $data['internal_notes'] ?? null,
                'labor_total' => 0.0000,
                'parts_total' => 0.0000,
                'subtotal' => 0.0000,
                'tax_amount' => 0.0000,
                'total_amount' => 0.0000,
                'received_at' => Carbon::now(),
                'promised_at' => !empty($data['promised_at']) ? Carbon::parse($data['promised_at']) : null,
            ]);

            return $order->load(['asset', 'customer', 'technician', 'branch']);
        });
    }

    public function addItems(string $tenantId, int $orderId, array $items): WorkshopOrder
    {
        return DB::transaction(function () use ($tenantId, $orderId, $items) {
            $order = WorkshopOrder::where('tenant_id', $tenantId)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->firstOrFail();

            if (in_array($order->status, ['delivered', 'cancelled'])) {
                throw ValidationException::withMessages([
                    'order' => ['No se pueden agregar ítems a una orden que ya está entregada o cancelada.'],
                ]);
            }

            foreach ($items as $itemData) {
                $unitPrice = isset($itemData['unit_price']) ? (float) $itemData['unit_price'] : 0.0;
                $description = $itemData['description'];
                $type = $itemData['type'] ?? 'labor';

                if ($type === 'part' && !empty($itemData['product_id'])) {
                    $product = Product::where('tenant_id', $tenantId)
                        ->where('id', $itemData['product_id'])
                        ->first();

                    if ($product) {
                        $unitPrice = (float) ($product->sale_price ?? $unitPrice);
                        if (empty($description)) {
                            $description = $product->name;
                        }
                    }
                }

                $quantity = (float) $itemData['quantity'];
                $subtotal = round($quantity * $unitPrice, 4);

                WorkshopOrderItem::create([
                    'tenant_id' => $tenantId,
                    'order_id' => $order->id,
                    'type' => $type,
                    'product_id' => $itemData['product_id'] ?? null,
                    'description' => $description,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                ]);
            }

            $this->recalculateOrderTotals($order);

            return $order->fresh(['items.product', 'asset', 'customer', 'technician', 'branch']);
        });
    }

    public function updateStatus(
        string $tenantId,
        int $orderId,
        string $status,
        ?string $diagnostic = null,
        ?string $internalNotes = null
    ): WorkshopOrder {
        return DB::transaction(function () use ($tenantId, $orderId, $status, $diagnostic, $internalNotes) {
            $order = WorkshopOrder::where('tenant_id', $tenantId)
                ->where('id', $orderId)
                ->lockForUpdate()
                ->with(['items.product', 'branch', 'technician'])
                ->firstOrFail();

            $updateData = ['status' => $status];

            if ($diagnostic !== null) {
                $updateData['diagnostic'] = $diagnostic;
            }

            if ($internalNotes !== null) {
                $updateData['internal_notes'] = $internalNotes;
            }

            if ($status === 'ready') {
                $updateData['completed_at'] = Carbon::now();
            }

            if ($status === 'delivered') {
                $updateData['delivered_at'] = Carbon::now();

                // Deducir repuestos del inventario en la entrega
                foreach ($order->items as $item) {
                    if ($item->type === 'part' && $item->product_id) {
                        $product = Product::where('tenant_id', $tenantId)->find($item->product_id);
                        if ($product && $product->type === 'product') {
                            $this->inventoryService->recordMovement(
                                product: $product,
                                branch: $order->branch,
                                type: 'sale',
                                quantity: (float) $item->quantity,
                                unitCost: (float) $product->cost_price,
                                referenceType: 'workshop_order',
                                referenceId: $order->id,
                                notes: "Repuesto instalado en Orden de Trabajo #{$order->order_number}",
                                user: $order->technician
                            );
                        }
                    }
                }
            }

            $order->update($updateData);

            return $order->fresh(['items.product', 'asset', 'customer', 'technician', 'branch']);
        });
    }

    private function recalculateOrderTotals(WorkshopOrder $order): void
    {
        $items = WorkshopOrderItem::where('order_id', $order->id)->get();
        $laborTotal = 0.0;
        $partsTotal = 0.0;

        foreach ($items as $item) {
            if ($item->type === 'labor') {
                $laborTotal += (float) $item->subtotal;
            } else {
                $partsTotal += (float) $item->subtotal;
            }
        }

        $subtotal = $laborTotal + $partsTotal;
        $tax = round($subtotal * self::IVA_RATE, 4);
        $total = round($subtotal + $tax, 4);

        $order->update([
            'labor_total' => $laborTotal,
            'parts_total' => $partsTotal,
            'subtotal' => $subtotal,
            'tax_amount' => $tax,
            'total_amount' => $total,
        ]);
    }

    private function generateOrderNumber(string $tenantId): string
    {
        $datePrefix = Carbon::now()->format('Ym');
        $count = WorkshopOrder::where('tenant_id', $tenantId)
            ->whereDate('created_at', Carbon::today())
            ->count() + 1;

        return sprintf('OT-%s-%04d', $datePrefix, $count);
    }
}

