<?php

namespace App\Modules\Restaurant\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRestaurantTableRequest extends FormRequest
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
            'area' => ['nullable', 'string', 'max:100'],
            'table_number' => [
                'required',
                'string',
                'max:50',
                Rule::unique('restaurant_tables', 'table_number')
                    ->where('tenant_id', $tenantId)
                    ->where('branch_id', $this->input('branch_id')),
            ],
            'capacity' => ['nullable', 'integer', 'min:1', 'max:50'],
        ];
    }
}
