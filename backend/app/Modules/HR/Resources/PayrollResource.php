<?php

namespace App\Modules\HR\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PayrollResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'payroll_code' => $this->payroll_code,
            'period_type' => $this->period_type,
            'period_start' => $this->period_start?->format('Y-m-d'),
            'period_end' => $this->period_end?->format('Y-m-d'),
            'total_gross' => (float) $this->total_gross,
            'total_deductions' => (float) $this->total_deductions,
            'total_net' => (float) $this->total_net,
            'status' => $this->status,
            'paid_at' => $this->paid_at?->toISOString(),
            'bank_account_id' => $this->bank_account_id,
            'bank_account_name' => $this->bankAccount?->name,
            'created_by' => $this->created_by,
            'creator_name' => $this->creator?->name,
            'items' => PayrollItemResource::collection($this->whenLoaded('items')),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

