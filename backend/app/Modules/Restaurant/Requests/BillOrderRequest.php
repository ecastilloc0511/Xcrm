<?php

namespace App\Modules\Restaurant\Requests;

use Illuminate\Foundation\Http\FormRequest;

class BillOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tip_percentage' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'custom_tip_amount' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}

