<?php

namespace App\Modules\Comms\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreWhatsAppTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();

        return [
            'name' => [
                'required',
                'string',
                'max:100',
                Rule::unique('whatsapp_templates')->where(fn ($q) => $q->where('tenant_id', $tenantId)->where('language', $this->language ?? 'es')),
            ],
            'category' => ['required', Rule::in(['marketing', 'utility', 'authentication'])],
            'language' => ['nullable', 'string', 'max:10'],
            'body_text' => ['required', 'string', 'max:1024'],
            'variables_sample' => ['nullable', 'array'],
        ];
    }
}
