<?php

namespace App\Core\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PreviewTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'channel' => ['sometimes', 'string', 'in:email,whatsapp,sms,internal'],
            'variables' => ['sometimes', 'array'],
        ];
    }
}

