<?php

namespace App\Modules\Fiscal\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IssueFelDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();

        return [
            'tipo_dte' => ['required', 'string', Rule::in(['FACT', 'FPEQ', 'FCAM', 'NCRE', 'NDEB'])],
            'invoice_id' => [
                'nullable',
                'uuid',
                Rule::exists('invoices', 'id')->where(fn ($q) => $q->where('tenant_id', $tenantId)->whereNull('deleted_at')),
            ],
            'internal_code' => ['nullable', 'string', 'max:50'],
            'receiver_tax_id' => ['nullable', 'string', 'max:30'],
            'receiver_name' => ['nullable', 'string', 'max:200'],
            'receiver_email' => ['nullable', 'email', 'max:150'],
            'receiver_address' => ['nullable', 'string', 'max:255'],
            'currency' => ['nullable', 'string', Rule::in(['GTQ', 'USD'])],
            'items' => ['required_without:invoice_id', 'array', 'min:1'],
            'items.*.bien_o_servicio' => ['nullable', 'string', Rule::in(['B', 'S', 'b', 's'])],
            'items.*.cantidad' => ['required_with:items', 'numeric', 'min:0.01'],
            'items.*.unidad_medida' => ['nullable', 'string', 'max:10'],
            'items.*.descripcion' => ['required_with:items', 'string', 'max:255'],
            'items.*.precio_unitario' => ['required_with:items', 'numeric', 'min:0'],
            'items.*.descuento' => ['nullable', 'numeric', 'min:0'],
            'complemento_data' => ['nullable', 'array'],
            'async' => ['nullable', 'boolean'],
        ];
    }
}
