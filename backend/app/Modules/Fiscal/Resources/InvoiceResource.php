<?php

namespace App\Modules\Fiscal\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'internal_code' => $this->internal_code,
            'dte_type' => $this->dte_type,
            'status' => $this->status,
            'dte_uuid' => $this->dte_uuid,
            'dte_series' => $this->dte_series,
            'dte_number' => $this->dte_number,
            'receiver_tax_id' => $this->receiver_tax_id,
            'receiver_name' => $this->receiver_name,
            'receiver_address' => $this->receiver_address,
            'receiver_email' => $this->receiver_email,
            'currency' => $this->currency,
            'exchange_rate' => (float)$this->exchange_rate,
            'subtotal' => (float)$this->subtotal,
            'discount_total' => (float)$this->discount_total,
            'tax_total' => (float)$this->tax_total,
            'total' => (float)$this->total,
            'issued_at' => $this->issued_at?->toISOString(),
            'certified_at' => $this->certified_at?->toISOString(),
            'annulled_at' => $this->annulled_at?->toISOString(),
            'annulment_reason' => $this->annulment_reason,
            'xml_signed' => $this->xml_signed,
            'customer' => $this->whenLoaded('customer', fn () => [
                'id' => $this->customer->id,
                'name' => $this->customer->name,
                'commercial_name' => $this->customer->commercial_name,
                'tax_id' => $this->customer->tax_id,
            ]),
            'branch' => $this->whenLoaded('branch', fn () => [
                'id' => $this->branch->id,
                'name' => $this->branch->name,
                'code' => $this->branch->code,
            ]),
            'quote' => $this->whenLoaded('quote', fn () => [
                'id' => $this->quote->id,
                'quote_number' => $this->quote->quote_number,
            ]),
            'items' => InvoiceItemResource::collection($this->whenLoaded('items')),
            'items_count' => $this->items()->count(),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
