<?php

namespace App\Modules\Pos\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PosCashShiftResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'branch_id' => $this->branch_id,
            'branch_name' => $this->branch?->name,
            'user_id' => $this->user_id,
            'user_name' => $this->user?->name,
            'opened_at' => $this->opened_at?->toISOString(),
            'closed_at' => $this->closed_at?->toISOString(),
            'opening_amount' => (float) $this->opening_amount,
            'closing_expected_amount' => (float) $this->closing_expected_amount,
            'closing_counted_amount' => $this->closing_counted_amount !== null ? (float) $this->closing_counted_amount : null,
            'difference_amount' => (float) $this->difference_amount,
            'status' => $this->status,
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

