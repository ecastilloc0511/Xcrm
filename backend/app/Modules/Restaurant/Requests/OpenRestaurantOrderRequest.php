<?php

namespace App\Modules\Restaurant\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class OpenRestaurantOrderRequest extends FormRequest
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
            'table_id' => [
                'required',
                'integer',
                Rule::exists('restaurant_tables', 'id')->where('tenant_id', $tenantId),
            ],
            'diners_count' => ['nullable', 'integer', 'min:1', 'max:50'],
            'customer_id' => [
                'nullable',
                'string',
                Rule::exists('customers', 'id')->where('tenant_id', $tenantId),
            ],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
