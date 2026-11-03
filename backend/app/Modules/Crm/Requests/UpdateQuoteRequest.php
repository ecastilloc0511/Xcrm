<?php

namespace App\Modules\Crm\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateQuoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();
        $quoteId = $this->route('quote')?->id ?? $this->route('quote');

        return [
            'quote_number' => [
                'sometimes',
                'string',
                'max:50',
                Rule::unique('quotes')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at'))->ignore($quoteId),
            ],
            'title' => ['sometimes', 'string', 'max:191'],
            'customer_id' => [
                'sometimes',
                'uuid',
                Rule::exists('customers', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'opportunity_id' => [
                'nullable',
                'uuid',
                Rule::exists('opportunities', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'branch_id' => [
                'nullable',
                'uuid',
                Rule::exists('branches', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'status' => ['sometimes', 'string', Rule::in(['draft', 'sent', 'accepted', 'rejected', 'expired'])],
            'currency' => ['nullable', 'string', Rule::in(['GTQ', 'USD'])],
            'exchange_rate' => ['nullable', 'numeric', 'min:0.0001'],
            'issued_date' => ['sometimes', 'date'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'terms_and_conditions' => ['nullable', 'string', 'max:5000'],
            
            // Items opcionales si se actualizan
            'items' => ['sometimes', 'array', 'min:1'],
            'items.*.description' => ['required_with:items', 'string', 'max:255'],
            'items.*.quantity' => ['required_with:items', 'numeric', 'min:0.0001'],
            'items.*.unit_price' => ['required_with:items', 'numeric', 'min:0'],
            'items.*.discount_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'items.*.tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ];
    }
}

