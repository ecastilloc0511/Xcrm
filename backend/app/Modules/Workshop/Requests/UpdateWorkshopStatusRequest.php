<?php

namespace App\Modules\Workshop\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateWorkshopStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => [
                'required',
                'in:reception,diagnosing,waiting_approval,in_progress,ready,delivered,cancelled',
            ],
            'diagnostic' => ['nullable', 'string', 'max:1000'],
            'internal_notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}

