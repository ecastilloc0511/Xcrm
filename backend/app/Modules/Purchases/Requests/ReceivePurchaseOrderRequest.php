<?php

namespace App\Modules\Purchases\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReceivePurchaseOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'supplier_invoice_number' => ['nullable', 'string', 'max:50'],
        ];
    }
}

