<?php

namespace App\Modules\Ai\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AiChatRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'prompt' => ['required', 'string', 'max:4000'],
            'conversation_id' => ['nullable', 'integer'],
            'context_type' => ['nullable', Rule::in(['general', 'customer', 'lead', 'opportunity', 'quote'])],
            'context_id' => ['nullable', 'string', 'max:50'],
        ];
    }
}

