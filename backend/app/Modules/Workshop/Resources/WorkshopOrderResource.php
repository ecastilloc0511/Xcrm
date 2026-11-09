<?php

namespace App\Modules\Workshop\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WorkshopOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'branch_id' => $this->branch_id,
            'branch_name' => $this->branch?->name,
            'customer_id' => $this->customer_id,
            'customer_name' => $this->customer?->name,
            'asset_id' => $this->asset_id,
            'asset' => $this->asset ? new WorkshopAssetResource($this->asset) : null,
            'technician_id' => $this->technician_id,
            'technician_name' => $this->technician?->name,
            'order_number' => $this->order_number,
            'status' => $this->status,
            'entry_mileage' => $this->entry_mileage !== null ? (float) $this->entry_mileage : null,
            'fuel_level' => $this->fuel_level,
            'customer_complaint' => $this->customer_complaint,
            'diagnostic' => $this->diagnostic,
            'internal_notes' => $this->internal_notes,
            'labor_total' => (float) $this->labor_total,
            'parts_total' => (float) $this->parts_total,
            'subtotal' => (float) $this->subtotal,
            'tax_amount' => (float) $this->tax_amount,
            'total_amount' => (float) $this->total_amount,
            'received_at' => $this->received_at?->toISOString(),
            'promised_at' => $this->promised_at?->toISOString(),
            'completed_at' => $this->completed_at?->toISOString(),
            'delivered_at' => $this->delivered_at?->toISOString(),
            'items' => $this->items ? $this->items->map(function ($item) {
                return [
                    'id' => $item->id,
                    'type' => $item->type,
                    'product_id' => $item->product_id,
                    'product_sku' => $item->product?->sku,
                    'description' => $item->description,
                    'quantity' => (float) $item->quantity,
                    'unit_price' => (float) $item->unit_price,
                    'subtotal' => (float) $item->subtotal,
                ];
            }) : [],
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

