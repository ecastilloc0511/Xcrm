<?php

namespace App\Modules\HR\Requests;

use Illuminate\Foundation\Http\FormRequest;

class GeneratePayrollRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'period_type' => ['required', 'in:biweekly,monthly'],
            'period_start' => ['required', 'date'],
            'period_end' => ['required', 'date', 'after_or_equal:period_start'],
            'items' => ['nullable', 'array'],
            'items.*.commissions' => ['nullable', 'numeric', 'min:0'],
            'items.*.overtime_pay' => ['nullable', 'numeric', 'min:0'],
            'items.*.isr_deduction' => ['nullable', 'numeric', 'min:0'],
            'items.*.other_deductions' => ['nullable', 'numeric', 'min:0'],
            'items.*.notes' => ['nullable', 'string', 'max:255'],
        ];
    }
}

