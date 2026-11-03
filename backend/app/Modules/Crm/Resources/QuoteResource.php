<?php

namespace App\Modules\Crm\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class QuoteResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'quote_number' => $this->quote_number,
            'title' => $this->title,
            'status' => $this->status,
            'currency' => $this->currency,
            'exchange_rate' => (float)$this->exchange_rate,
            'subtotal' => (float)$this->subtotal,
            'discount_total' => (float)$this->discount_total,
            'tax_total' => (float)$this->tax_total,
            'total' => (float)$this->total,
            'notes' => $this->notes,
            'terms_and_conditions' => $this->terms_and_conditions,
            'issued_date' => $this->issued_date?->format('Y-m-d'),
            'due_date' => $this->due_date?->format('Y-m-d'),
            'sent_at' => $this->sent_at?->toISOString(),
            'accepted_at' => $this->accepted_at?->toISOString(),
            'rejected_at' => $this->rejected_at?->toISOString(),
            'customer' => $this->whenLoaded('customer', fn () => [
                'id' => $this->customer->id,
                'name' => $this->customer->name,
                'commercial_name' => $this->customer->commercial_name,
                'tax_id' => $this->customer->tax_id,
                'email' => $this->customer->email,
                'phone' => $this->customer->phone,
                'address' => $this->customer->address,
            ]),
            'opportunity' => $this->whenLoaded('opportunity', fn () => [
                'id' => $this->opportunity->id,
                'name' => $this->opportunity->name,
                'code' => $this->opportunity->code,
                'status' => $this->opportunity->status,
            ]),
            'branch' => $this->whenLoaded('branch', fn () => [
                'id' => $this->branch->id,
                'name' => $this->branch->name,
                'code' => $this->branch->code,
            ]),
            'items' => QuoteItemResource::collection($this->whenLoaded('items')),
            'items_count' => $this->items()->count(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

