<?php

namespace App\Modules\Crm\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class QuoteItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'description' => $this->description,
            'quantity' => (float)$this->quantity,
            'unit_price' => (float)$this->unit_price,
            'discount_percent' => (float)$this->discount_percent,
            'discount_amount' => (float)$this->discount_amount,
            'tax_rate' => (float)$this->tax_rate,
            'tax_amount' => (float)$this->tax_amount,
            'line_total' => (float)$this->line_total,
        ];
    }
}

