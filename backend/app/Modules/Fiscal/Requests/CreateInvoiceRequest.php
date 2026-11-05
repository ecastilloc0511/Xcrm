<?php

namespace App\Modules\Fiscal\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();

        return [
            'internal_code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('invoices')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'dte_type' => ['required', 'string', Rule::in(['FACT', 'FCAM', 'FPEQ', 'NCRE'])],
            'customer_id' => [
                'required',
                'uuid',
                Rule::exists('customers', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'branch_id' => [
                'nullable',
                'uuid',
                Rule::exists('branches', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'quote_id' => [
                'nullable',
                'uuid',
                Rule::exists('quotes', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'receiver_tax_id' => ['required', 'string', 'max:30'],
            'receiver_name' => ['required', 'string', 'max:200'],
            'receiver_address' => ['nullable', 'string', 'max:255'],
            'receiver_email' => ['nullable', 'email', 'max:150'],
            'currency' => ['nullable', 'string', Rule::in(['GTQ', 'USD'])],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_type' => ['nullable', 'string', Rule::in(['bien', 'servicio'])],
            'items.*.description' => ['required', 'string', 'max:255'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.0001'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.discount_amount' => ['nullable', 'numeric', 'min:0'],
            'items.*.tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
        ];
    }
}
