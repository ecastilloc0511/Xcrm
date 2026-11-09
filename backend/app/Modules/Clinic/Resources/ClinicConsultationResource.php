<?php

namespace App\Modules\Clinic\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ClinicConsultationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'branch_id' => $this->branch_id,
            'branch_name' => $this->branch?->name,
            'doctor_id' => $this->doctor_id,
            'doctor_name' => $this->doctor?->name,
            'medical_record_id' => $this->medical_record_id,
            'record_number' => $this->medicalRecord?->record_number,
            'patient_id' => $this->medicalRecord?->customer_id,
            'patient_name' => $this->medicalRecord?->customer?->name,
            'patient_phone' => $this->medicalRecord?->customer?->phone,
            'appointment_id' => $this->appointment_id,
            'consultation_number' => $this->consultation_number,
            'reason_for_visit' => $this->reason_for_visit,
            'vitals' => [
                'blood_pressure' => $this->blood_pressure,
                'heart_rate' => $this->heart_rate,
                'respiratory_rate' => $this->respiratory_rate,
                'temperature' => $this->temperature !== null ? (float) $this->temperature : null,
                'weight_kg' => $this->weight_kg !== null ? (float) $this->weight_kg : null,
                'height_cm' => $this->height_cm !== null ? (float) $this->height_cm : null,
            ],
            'physical_examination' => $this->physical_examination,
            'diagnosis' => $this->diagnosis,
            'treatment_plan' => $this->treatment_plan,
            'consultation_date' => $this->consultation_date?->toISOString(),
            'status' => $this->status,
            'prescription' => $this->prescription ? new ClinicPrescriptionResource($this->prescription) : null,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

