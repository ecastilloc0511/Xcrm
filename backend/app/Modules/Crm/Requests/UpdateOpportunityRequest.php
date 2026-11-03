<?php

namespace App\Modules\Crm\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateOpportunityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();
        $opportunityId = $this->route('opportunity') ? (is_string($this->route('opportunity')) ? $this->route('opportunity') : $this->route('opportunity')->id) : null;

        return [
            'code' => [
                'sometimes',
                'required',
                'string',
                'max:50',
                Rule::unique('opportunities')
                    ->ignore($opportunityId)
                    ->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'customer_id' => [
                'sometimes',
                'required',
                'uuid',
                Rule::exists('customers', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'pipeline_id' => [
                'sometimes',
                'required',
                'uuid',
                Rule::exists('pipelines', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'pipeline_stage_id' => [
                'sometimes',
                'required',
                'uuid',
                Rule::exists('pipeline_stages', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)),
            ],
            'lead_id' => [
                'nullable',
                'uuid',
                Rule::exists('leads', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'assigned_user_id' => ['nullable', 'integer', 'exists:users,id'],
            'amount' => ['nullable', 'numeric', 'min:0'],
            'currency' => ['nullable', 'string', Rule::in(['GTQ', 'USD'])],
            'probability' => ['nullable', 'integer', 'min:0', 'max:100'],
            'expected_close_date' => ['nullable', 'date'],
            'status' => ['nullable', 'string', Rule::in(['open', 'won', 'lost', 'cancelled'])],
            'lost_reason' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ];
    }
}

