<?php

namespace App\Modules\Integrations\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ConnectProviderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'provider_id' => ['required', 'integer', 'exists:integration_providers,id'],
            'name' => ['required', 'string', 'max:255'],
            'credentials' => ['required', 'array'],
        ];
    }
}

