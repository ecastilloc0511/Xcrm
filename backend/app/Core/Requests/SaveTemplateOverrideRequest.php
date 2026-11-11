<?php

namespace App\Core\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SaveTemplateOverrideRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'string', 'max:120'],
            'subject' => ['nullable', 'string', 'max:255'],
            'body_html' => ['required', 'string'],
            'body_text' => ['nullable', 'string'],
            'channel' => ['sometimes', 'string', 'in:email,whatsapp,sms,internal'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}

