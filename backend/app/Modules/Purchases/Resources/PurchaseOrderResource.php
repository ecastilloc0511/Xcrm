<?php

namespace App\Modules\Purchases\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PurchaseOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'branch_id' => $this->branch_id,
            'branch_name' => $this->branch?->name,
            'supplier_id' => $this->supplier_id,
            'supplier_name' => $this->supplier?->name,
            'user_id' => $this->user_id,
            'user_name' => $this->user?->name,
            'order_number' => $this->order_number,
            'status' => $this->status,
            'payment_terms' => $this->payment_terms,
            'subtotal' => (float) $this->subtotal,
            'tax_amount' => (float) $this->tax_amount,
            'total_amount' => (float) $this->total_amount,
            'ordered_at' => $this->ordered_at?->toISOString(),
            'received_at' => $this->received_at?->toISOString(),
            'supplier_invoice_number' => $this->supplier_invoice_number,
            'notes' => $this->notes,
            'items' => $this->items ? $this->items->map(function ($item) {
                return [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product?->name,
                    'product_sku' => $item->product?->sku,
                    'quantity' => (float) $item->quantity,
                    'unit_cost' => (float) $item->unit_cost,
                    'subtotal' => (float) $item->subtotal,
                ];
            }) : [],
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

