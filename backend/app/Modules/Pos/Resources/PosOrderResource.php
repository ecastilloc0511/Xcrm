<?php

namespace App\Modules\Pos\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PosOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'order_number' => $this->order_number,
            'branch_id' => $this->branch_id,
            'branch_name' => $this->branch?->name,
            'customer_id' => $this->customer_id,
            'customer_name' => $this->customer?->name ?? 'Consumidor Final',
            'user_id' => $this->user_id,
            'user_name' => $this->user?->name,
            'payment_method' => $this->payment_method,
            'subtotal' => (float) $this->subtotal,
            'discount_total' => (float) $this->discount_total,
            'tax_total' => (float) $this->tax_total,
            'total' => (float) $this->total,
            'amount_received' => (float) $this->amount_received,
            'change_returned' => (float) $this->change_returned,
            'status' => $this->status,
            'items' => $this->items->map(fn ($item) => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'description' => $item->description,
                'quantity' => (float) $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'discount' => (float) $item->discount,
                'subtotal' => (float) $item->subtotal,
                'tax_amount' => (float) $item->tax_amount,
                'total' => (float) $item->total,
            ]),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

