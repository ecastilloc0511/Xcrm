<?php

namespace App\Core\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SaveWebWidgetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'title' => ['sometimes', 'string', 'max:120'],
            'subtitle' => ['sometimes', 'string', 'max:150'],
            'welcome_message' => ['nullable', 'string', 'max:1000'],
            'avatar_url' => ['nullable', 'string', 'max:500'],
            'primary_color' => ['sometimes', 'string', 'regex:/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/'],
            'position' => ['sometimes', 'string', 'in:bottom-right,bottom-left'],
            'theme_mode' => ['sometimes', 'string', 'in:light,dark,system'],
            'allowed_domains' => ['sometimes', 'array'],
            'allowed_domains.*' => ['string', 'max:255'],
            'require_contact_info' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}

