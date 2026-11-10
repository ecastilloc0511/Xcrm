<?php

namespace App\Modules\Finance\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBankAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'bank_name' => ['required', 'string', 'max:255'],
            'account_number' => ['required', 'string', 'max:100'],
            'account_type' => ['required', 'in:monetary,savings,petty_cash'],
            'currency' => ['required', 'string', 'size:3', 'in:GTQ,USD'],
            'initial_balance' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}

