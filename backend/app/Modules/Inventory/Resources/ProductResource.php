<?php

namespace App\Modules\Inventory\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $totalStock = (float) $this->stocks->sum('current_stock');

        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'category_id' => $this->category_id,
            'category_name' => $this->category?->name,
            'sku' => $this->sku,
            'barcode' => $this->barcode,
            'name' => $this->name,
            'description' => $this->description,
            'type' => $this->type,
            'unit_of_measure' => $this->unit_of_measure,
            'cost_price' => (float) $this->cost_price,
            'sale_price' => (float) $this->sale_price,
            'tax_rate' => (float) $this->tax_rate,
            'min_stock_alert' => (float) $this->min_stock_alert,
            'is_active' => (bool) $this->is_active,
            'total_stock' => $totalStock,
            'stocks_by_branch' => $this->stocks->map(fn ($s) => [
                'branch_id' => $s->branch_id,
                'branch_name' => $s->branch?->name,
                'current_stock' => (float) $s->current_stock,
                'reserved_stock' => (float) $s->reserved_stock,
            ]),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
