<?php

namespace App\Modules\Crm\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();
        $leadId = $this->route('lead')?->id ?? $this->route('id');

        return [
            'code' => [
                'sometimes',
                'required',
                'string',
                'max:30',
                Rule::unique('leads')
                    ->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at'))
                    ->ignore($leadId),
            ],
            'title' => ['sometimes', 'required', 'string', 'max:200'],
            'first_name' => ['sometimes', 'required', 'string', 'max:100'],
            'last_name' => ['nullable', 'string', 'max:100'],
            'company_name' => ['nullable', 'string', 'max:200'],
            'email' => ['nullable', 'email', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'source' => ['nullable', 'string', Rule::in(['web', 'referral', 'whatsapp', 'phone', 'event', 'campaign', 'other'])],
            'status' => ['nullable', 'string', Rule::in(['new', 'contacted', 'qualified', 'unqualified', 'converted'])],
            'rating' => ['nullable', 'string', Rule::in(['hot', 'warm', 'cold'])],
            'estimated_value' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
        ];
    }
}

