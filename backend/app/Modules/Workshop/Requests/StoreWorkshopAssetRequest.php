<?php

namespace App\Modules\Workshop\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreWorkshopAssetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();

        return [
            'customer_id' => [
                'required',
                'string',
                Rule::exists('customers', 'id')->where('tenant_id', $tenantId),
            ],
            'asset_type' => ['nullable', 'string', 'in:vehicle,machinery,electronic,appliance'],
            'brand' => ['required', 'string', 'max:100'],
            'model' => ['required', 'string', 'max:100'],
            'year' => ['nullable', 'integer', 'min:1950', 'max:2050'],
            'identifier' => ['required', 'string', 'max:100'],
            'color' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}

