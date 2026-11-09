<?php

namespace App\Modules\Clinic\Requests;

use App\Core\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreConsultationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tenantId = TenantContext::id();

        return [
            'branch_id' => [
                'required',
                'string',
                Rule::exists('branches', 'id')->where('tenant_id', $tenantId),
            ],
            'medical_record_id' => [
                'required',
                'integer',
                Rule::exists('clinic_medical_records', 'id')->where('tenant_id', $tenantId),
            ],
            'appointment_id' => [
                'nullable',
                'integer',
                Rule::exists('appointments', 'id')->where('tenant_id', $tenantId),
            ],
            'reason_for_visit' => ['required', 'string', 'max:1000'],
            'blood_pressure' => ['nullable', 'string', 'max:20'],
            'heart_rate' => ['nullable', 'integer', 'min:30', 'max:250'],
            'respiratory_rate' => ['nullable', 'integer', 'min:5', 'max:100'],
            'temperature' => ['nullable', 'numeric', 'min:30', 'max:45'],
            'weight_kg' => ['nullable', 'numeric', 'min:1', 'max:500'],
            'height_cm' => ['nullable', 'numeric', 'min:20', 'max:260'],
            'physical_examination' => ['nullable', 'string', 'max:2000'],
            'diagnosis' => ['required', 'string', 'max:1000'],
            'treatment_plan' => ['required', 'string', 'max:2000'],
            'prescription' => ['nullable', 'array'],
            'prescription.medications' => ['required_with:prescription', 'array'],
            'prescription.medications.*.name' => ['required', 'string', 'max:200'],
            'prescription.medications.*.dose' => ['required', 'string', 'max:100'],
            'prescription.medications.*.frequency' => ['required', 'string', 'max:100'],
            'prescription.medications.*.duration_days' => ['nullable', 'integer', 'min:1'],
            'prescription.medications.*.instructions' => ['nullable', 'string', 'max:255'],
            'prescription.general_recommendations' => ['nullable', 'string', 'max:1000'],
            'prescription.expires_at' => ['nullable', 'date'],
        ];
    }
}

