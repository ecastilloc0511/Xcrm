<?php

namespace App\Modules\HR\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PayrollItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'employee_id' => $this->employee_id,
            'employee_code' => $this->employee?->employee_code ?? 'N/A',
            'employee_name' => $this->employee?->full_name ?? 'N/A',
            'position' => $this->employee?->position ?? 'N/A',
            'base_salary' => (float) $this->base_salary,
            'bonus_incentive' => (float) $this->bonus_incentive,
            'commissions' => (float) $this->commissions,
            'overtime_pay' => (float) $this->overtime_pay,
            'gross_total' => (float) $this->gross_total,
            'igss_deduction' => (float) $this->igss_deduction,
            'isr_deduction' => (float) $this->isr_deduction,
            'other_deductions' => (float) $this->other_deductions,
            'total_deductions' => (float) $this->total_deductions,
            'net_pay' => (float) $this->net_pay,
            'notes' => $this->notes,
        ];
    }
}

