<?php

namespace App\Modules\Restaurant\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RestaurantOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'branch_id' => $this->branch_id,
            'table_id' => $this->table_id,
            'table_number' => $this->table?->table_number,
            'area' => $this->table?->area,
            'customer_id' => $this->customer_id,
            'customer_name' => $this->customer?->name,
            'waiter_id' => $this->waiter_id,
            'waiter_name' => $this->waiter?->name,
            'order_number' => $this->order_number,
            'diners_count' => $this->diners_count,
            'status' => $this->status,
            'notes' => $this->notes,
            'subtotal' => (float) $this->subtotal,
            'tax_amount' => (float) $this->tax_amount,
            'tip_amount' => (float) $this->tip_amount,
            'total_amount' => (float) $this->total_amount,
            'opened_at' => $this->opened_at?->toISOString(),
            'closed_at' => $this->closed_at?->toISOString(),
            'items' => $this->items ? $this->items->map(function ($item) {
                return [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'name' => $item->name,
                    'quantity' => (float) $item->quantity,
                    'unit_price' => (float) $item->unit_price,
                    'subtotal' => (float) $item->subtotal,
                    'kitchen_notes' => $item->kitchen_notes,
                    'kitchen_status' => $item->kitchen_status,
                ];
            }) : [],
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

