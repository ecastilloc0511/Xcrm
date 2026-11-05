<?php

namespace App\Modules\Inventory\Services;

use App\Core\Models\Branch;
use App\Models\User;
use App\Modules\Inventory\Models\InventoryMovement;
use App\Modules\Inventory\Models\InventoryStock;
use App\Modules\Inventory\Models\Product;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class InventoryService
{
    /**
     * Record an inventory movement and update the stock of the branch atomically.
     *
     * @throws InvalidArgumentException
     */
    public function recordMovement(
        Product $product,
        Branch $branch,
        string $type,
        float $quantity,
        ?float $unitCost = null,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?string $notes = null,
        ?User $user = null
    ): InventoryMovement {
        // Enforce tenant boundary
        if ($product->tenant_id !== $branch->tenant_id) {
            throw new InvalidArgumentException('El producto y la sucursal deben pertenecer a la misma empresa (Tenant Isolation).');
        }

        if ($user && $user->tenant_id && $user->tenant_id !== $product->tenant_id) {
            throw new InvalidArgumentException('El usuario que registra el movimiento no pertenece a la misma empresa.');
        }

        return DB::transaction(function () use ($product, $branch, $type, $quantity, $unitCost, $referenceType, $referenceId, $notes, $user) {
            /** @var InventoryStock $stock */
            $stock = InventoryStock::firstOrCreate(
                [
                    'tenant_id' => $product->tenant_id,
                    'product_id' => $product->id,
                    'branch_id' => $branch->id,
                ],
                [
                    'current_stock' => 0.0000,
                    'reserved_stock' => 0.0000,
                ]
            );

            $stockBefore = (float) $stock->current_stock;
            $unitCost = $unitCost ?? (float) $product->cost_price;

            switch ($type) {
                case 'entry':
                case 'transfer_in':
                    $delta = abs($quantity);
                    $stockAfter = $stockBefore + $delta;
                    break;

                case 'exit':
                case 'sale':
                case 'transfer_out':
                    $delta = -abs($quantity);
                    $stockAfter = $stockBefore + $delta;
                    break;

                case 'adjustment':
                default:
                    $delta = $quantity; // can be positive or negative
                    $stockAfter = $stockBefore + $delta;
                    break;
            }

            // Update stock record
            $stock->current_stock = $stockAfter;
            $stock->save();

            // Create kardex movement audit
            return InventoryMovement::create([
                'tenant_id' => $product->tenant_id,
                'product_id' => $product->id,
                'branch_id' => $branch->id,
                'user_id' => $user?->id,
                'type' => $type,
                'quantity' => $quantity,
                'unit_cost' => $unitCost,
                'stock_before' => $stockBefore,
                'stock_after' => $stockAfter,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'notes' => $notes,
            ]);
        });
    }

    /**
     * Adjust branch stock to a specific target quantity.
     */
    public function adjustStockToTarget(
        Product $product,
        Branch $branch,
        float $targetStock,
        ?string $notes = null,
        ?User $user = null
    ): InventoryMovement {
        if ($product->tenant_id !== $branch->tenant_id) {
            throw new InvalidArgumentException('El producto y la sucursal deben pertenecer a la misma empresa.');
        }

        $currentStock = (float) InventoryStock::where('product_id', $product->id)
            ->where('branch_id', $branch->id)
            ->value('current_stock') ?? 0.0;

        $delta = $targetStock - $currentStock;

        return $this->recordMovement(
            product: $product,
            branch: $branch,
            type: 'adjustment',
            quantity: $delta,
            unitCost: (float) $product->cost_price,
            referenceType: 'manual_adjustment',
            notes: $notes ?? "Ajuste manual a {$targetStock} unidades",
            user: $user
        );
    }
}
