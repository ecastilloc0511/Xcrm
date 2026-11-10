<?php

namespace App\Core\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UploadBrandingAssetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'asset_type' => ['required', 'string', 'in:logo,logo_dark,favicon,invoice_stamp,watermark'],
            'file' => [
                'required',
                'file',
                'max:2048', // 2MB
                'mimes:jpeg,png,webp,svg,ico',
            ],
        ];
    }
}

