<?php

namespace App\Modules\Purchases\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePurchaseOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();

        return [
            'branch_id' => [
                'required',
                'string',
                Rule::exists('branches', 'id')->where('tenant_id', $tenantId),
            ],
            'supplier_id' => [
                'required',
                'string',
                Rule::exists('suppliers', 'id')->where('tenant_id', $tenantId),
            ],
            'payment_terms' => ['nullable', 'string', 'in:cash,credit_15,credit_30,credit_60'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => [
                'required',
                'integer',
                Rule::exists('products', 'id')->where('tenant_id', $tenantId),
            ],
            'items.*.quantity' => ['required', 'numeric', 'min:0.01'],
            'items.*.unit_cost' => ['required', 'numeric', 'min:0'],
        ];
    }
}

