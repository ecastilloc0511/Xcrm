<?php

namespace App\Modules\Crm\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();

        return [
            'type' => ['sometimes', 'required', 'string', Rule::in(['task', 'call', 'meeting', 'note', 'reminder'])],
            'subject' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'due_date' => ['nullable', 'date'],
            'status' => ['nullable', 'string', Rule::in(['pending', 'completed', 'cancelled'])],
            'priority' => ['nullable', 'string', Rule::in(['low', 'medium', 'high', 'urgent'])],
            'assigned_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'customer_id' => [
                'nullable',
                'uuid',
                Rule::exists('customers', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'lead_id' => [
                'nullable',
                'uuid',
                Rule::exists('leads', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'opportunity_id' => [
                'nullable',
                'uuid',
                Rule::exists('opportunities', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'result' => ['nullable', 'string'],
        ];
    }
}

