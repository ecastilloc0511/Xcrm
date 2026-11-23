<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreDemoRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:150'],
            'company_name' => ['required', 'string', 'min:2', 'max:200'],
            'email' => ['required', 'email', 'max:150'],
            'phone' => ['required', 'string', 'min:8', 'max:50'],
            'employees_range' => ['nullable', 'string', 'in:1-5,6-20,21-50,50+'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
