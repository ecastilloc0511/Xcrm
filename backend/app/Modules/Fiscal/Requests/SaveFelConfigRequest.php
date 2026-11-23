<?php

namespace App\Modules\Fiscal\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveFelConfigRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'environment' => ['nullable', 'string', Rule::in(['sandbox', 'production'])],
            'infile_signing_url' => ['nullable', 'string', 'max:255'],
            'infile_certifying_url' => ['nullable', 'string', 'max:255'],
            'infile_prefijo_ws' => ['nullable', 'string', 'max:100'],
            'infile_llave_firma' => ['nullable', 'string'],
            'infile_llave_api' => ['nullable', 'string'],
            'nit_emisor' => ['required', 'string', 'max:30'],
            'nombre_emisor' => ['required', 'string', 'max:200'],
            'nombre_comercial' => ['nullable', 'string', 'max:200'],
            'afiliacion_iva' => ['nullable', 'string', Rule::in(['GEN', 'PEQ'])],
            'codigo_establecimiento' => ['nullable', 'string', 'max:20'],
            'correo_emisor' => ['nullable', 'email', 'max:150'],
            'direccion' => ['nullable', 'string', 'max:255'],
            'codigo_postal' => ['nullable', 'string', 'max:20'],
            'municipio' => ['nullable', 'string', 'max:100'],
            'departamento' => ['nullable', 'string', 'max:100'],
            'pais' => ['nullable', 'string', 'size:2'],
            'frases_config' => ['nullable', 'array'],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}
