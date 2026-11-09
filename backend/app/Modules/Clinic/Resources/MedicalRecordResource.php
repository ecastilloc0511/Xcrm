<?php

namespace App\Modules\Clinic\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MedicalRecordResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'customer_id' => $this->customer_id,
            'patient_name' => $this->customer?->name,
            'patient_email' => $this->customer?->email,
            'patient_phone' => $this->customer?->phone,
            'record_number' => $this->record_number,
            'blood_type' => $this->blood_type,
            'allergies' => $this->allergies,
            'pathological_history' => $this->pathological_history,
            'family_history' => $this->family_history,
            'emergency_contact_name' => $this->emergency_contact_name,
            'emergency_contact_phone' => $this->emergency_contact_phone,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

