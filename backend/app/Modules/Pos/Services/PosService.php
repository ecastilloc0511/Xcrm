<?php

namespace App\Modules\Pos\Services;

use App\Core\Models\Branch;
use App\Core\Models\Tenant;
use App\Models\User;
use App\Modules\Crm\Models\Customer;
use App\Modules\Inventory\Models\Product;
use App\Modules\Inventory\Services\InventoryService;
use App\Modules\Pos\Models\PosCashShift;
use App\Modules\Pos\Models\PosOrder;
use App\Modules\Pos\Models\PosOrderItem;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use RuntimeException;

class PosService
{
    public function __construct(
        protected InventoryService $inventoryService
    ) {}

    /**
     * Open a cash drawer shift for a user and branch.
     */
    public function openShift(
        Tenant $tenant,
        Branch $branch,
        User $user,
        float $openingAmount,
        ?string $notes = null
    ): PosCashShift {
        if ($branch->tenant_id !== $tenant->id) {
            throw new InvalidArgumentException('La sucursal no pertenece a la empresa actual.');
        }

        $existing = PosCashShift::where('tenant_id', $tenant->id)
            ->where('branch_id', $branch->id)
            ->where('user_id', $user->id)
            ->where('status', 'open')
            ->first();

        if ($existing) {
            return $existing;
        }

        return PosCashShift::create([
            'tenant_id' => $tenant->id,
            'branch_id' => $branch->id,
            'user_id' => $user->id,
            'opened_at' => now(),
            'opening_amount' => $openingAmount,
            'closing_expected_amount' => $openingAmount,
            'status' => 'open',
            'notes' => $notes,
        ]);
    }

    /**
     * Close a cash drawer shift with physical count.
     */
    public function closeShift(
        PosCashShift $shift,
        float $countedAmount,
        ?string $notes = null
    ): PosCashShift {
        if ($shift->status === 'closed') {
            throw new RuntimeException('El turno de caja ya ha sido cerrado previamente.');
        }

        $expected = (float) $shift->closing_expected_amount;
        $difference = $countedAmount - $expected;

        $shift->update([
            'closed_at' => now(),
            'closing_counted_amount' => $countedAmount,
            'difference_amount' => $difference,
            'status' => 'closed',
            'notes' => $notes ?? $shift->notes,
        ]);

        return $shift;
    }

    /**
     * Retrieve the currently open shift for user and branch.
     */
    public function getActiveShift(Tenant $tenant, Branch $branch, User $user): ?PosCashShift
    {
        return PosCashShift::where('tenant_id', $tenant->id)
            ->where('branch_id', $branch->id)
            ->where('user_id', $user->id)
            ->where('status', 'open')
            ->first();
    }

    /**
     * Execute a point of sale checkout transaction atomically.
     */
    public function checkout(
        Tenant $tenant,
        Branch $branch,
        User $user,
        array $orderData,
        array $items
    ): PosOrder {
        if ($branch->tenant_id !== $tenant->id) {
            throw new InvalidArgumentException('La sucursal no pertenece a la empresa actual.');
        }

        return DB::transaction(function () use ($tenant, $branch, $user, $orderData, $items) {
            // Find active shift
            $shift = $this->getActiveShift($tenant, $branch, $user);

            // Sequential order number per tenant
            $count = PosOrder::where('tenant_id', $tenant->id)->count() + 1;
            $orderNumber = sprintf('POS-%s-%05d', $branch->code ?? '01', $count);

            $subtotalSum = 0.0;
            $taxSum = 0.0;
            $totalSum = 0.0;

            // Pre-calculate items
            $processedItems = [];
            foreach ($items as $item) {
                /** @var Product $product */
                $product = Product::where('id', $item['product_id'])->firstOrFail();

                $qty = (float) $item['quantity'];
                $price = (float) ($item['unit_price'] ?? $product->sale_price);
                $discount = (float) ($item['discount'] ?? 0);

                $itemSubtotal = ($qty * $price) - $discount;
                // SAT Guatemala 12% IVA included in gross price
                $itemTax = $itemSubtotal - ($itemSubtotal / 1.12);
                $itemTotal = $itemSubtotal;

                $subtotalSum += ($itemSubtotal - $itemTax);
                $taxSum += $itemTax;
                $totalSum += $itemTotal;

                $processedItems[] = [
                    'product' => $product,
                    'description' => $product->name,
                    'quantity' => $qty,
                    'unit_price' => $price,
                    'discount' => $discount,
                    'subtotal' => $itemSubtotal - $itemTax,
                    'tax_amount' => $itemTax,
                    'total' => $itemTotal,
                ];
            }

            $amountReceived = (float) ($orderData['amount_received'] ?? $totalSum);
            $changeReturned = max(0.0, $amountReceived - $totalSum);

            /** @var PosOrder $order */
            $order = PosOrder::create([
                'tenant_id' => $tenant->id,
                'branch_id' => $branch->id,
                'shift_id' => $shift?->id,
                'customer_id' => $orderData['customer_id'] ?? null,
                'user_id' => $user->id,
                'order_number' => $orderNumber,
                'payment_method' => $orderData['payment_method'] ?? 'cash',
                'subtotal' => $subtotalSum,
                'discount_total' => (float) ($orderData['discount_total'] ?? 0),
                'tax_total' => $taxSum,
                'total' => $totalSum,
                'amount_received' => $amountReceived,
                'change_returned' => $changeReturned,
                'status' => 'completed',
            ]);

            // Save items & deduct inventory stock
            foreach ($processedItems as $pItem) {
                PosOrderItem::create([
                    'tenant_id' => $tenant->id,
                    'pos_order_id' => $order->id,
                    'product_id' => $pItem['product']->id,
                    'description' => $pItem['description'],
                    'quantity' => $pItem['quantity'],
                    'unit_price' => $pItem['unit_price'],
                    'discount' => $pItem['discount'],
                    'subtotal' => $pItem['subtotal'],
                    'tax_amount' => $pItem['tax_amount'],
                    'total' => $pItem['total'],
                ]);

                // Deduct stock if it is a physical product
                if ($pItem['product']->type === 'product') {
                    $this->inventoryService->recordMovement(
                        product: $pItem['product'],
                        branch: $branch,
                        type: 'sale',
                        quantity: $pItem['quantity'],
                        referenceType: 'pos_order',
                        referenceId: $order->id,
                        notes: "Venta en mostrador POS orden #{$order->order_number}",
                        user: $user
                    );
                }
            }

            // Update shift expected amount if paid in cash
            if ($shift && ($order->payment_method === 'cash')) {
                $shift->increment('closing_expected_amount', $order->total);
            }

            return $order->load(['items.product', 'customer', 'branch', 'user']);
        });
    }
}

