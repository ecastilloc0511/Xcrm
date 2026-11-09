<?php

namespace App\Modules\Comms\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SendWhatsAppMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();

        return [
            'phone' => ['required', 'string', 'max:30'],
            'body' => ['required', 'string', 'max:4000'],
            'customer_id' => [
                'nullable',
                'uuid',
                Rule::exists('customers', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
        ];
    }
}
