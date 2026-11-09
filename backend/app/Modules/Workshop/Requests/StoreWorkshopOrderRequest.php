<?php

namespace App\Modules\Workshop\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreWorkshopOrderRequest extends FormRequest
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
            'customer_id' => [
                'required',
                'string',
                Rule::exists('customers', 'id')->where('tenant_id', $tenantId),
            ],
            'asset_id' => [
                'required',
                'integer',
                Rule::exists('workshop_assets', 'id')->where('tenant_id', $tenantId),
            ],
            'technician_id' => [
                'nullable',
                'integer',
                Rule::exists('users', 'id'),
            ],
            'entry_mileage' => ['nullable', 'numeric', 'min:0'],
            'fuel_level' => ['nullable', 'string', 'max:20'],
            'customer_complaint' => ['required', 'string', 'max:1000'],
            'diagnostic' => ['nullable', 'string', 'max:1000'],
            'internal_notes' => ['nullable', 'string', 'max:500'],
            'promised_at' => ['nullable', 'date'],
        ];
    }
}

