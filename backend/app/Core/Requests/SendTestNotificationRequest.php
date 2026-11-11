<?php

namespace App\Core\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SendTestNotificationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'recipient' => ['required', 'string', 'max:255'],
            'channel' => ['sometimes', 'string', 'in:email,whatsapp,sms,internal'],
        ];
    }
}

