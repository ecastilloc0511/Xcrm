<?php

namespace App\Modules\Clinic\Services;

use App\Modules\Appointments\Models\Appointment;
use App\Modules\Clinic\Models\ClinicConsultation;
use App\Modules\Clinic\Models\ClinicPrescription;
use App\Modules\Clinic\Models\MedicalRecord;
use App\Modules\Crm\Models\Customer;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class ClinicService
{
    public function getOrCreateRecord(string $tenantId, string $customerId, array $data = []): MedicalRecord
    {
        $customer = Customer::where('tenant_id', $tenantId)->where('id', $customerId)->firstOrFail();

        $record = MedicalRecord::where('tenant_id', $tenantId)
            ->where('customer_id', $customerId)
            ->first();

        if ($record) {
            if (!empty($data)) {
                $record->update(array_filter($data));
            }
            return $record;
        }

        $count = MedicalRecord::where('tenant_id', $tenantId)->count() + 1;
        $recordNumber = sprintf('EXP-%05d', $count);

        return MedicalRecord::create([
            'tenant_id' => $tenantId,
            'customer_id' => $customer->id,
            'record_number' => $recordNumber,
            'blood_type' => $data['blood_type'] ?? null,
            'allergies' => $data['allergies'] ?? null,
            'pathological_history' => $data['pathological_history'] ?? null,
            'family_history' => $data['family_history'] ?? null,
            'emergency_contact_name' => $data['emergency_contact_name'] ?? null,
            'emergency_contact_phone' => $data['emergency_contact_phone'] ?? null,
        ]);
    }

    public function recordConsultation(
        string $tenantId,
        string $branchId,
        int $doctorId,
        int $recordId,
        array $data,
        ?array $prescriptionData = null
    ): ClinicConsultation {
        return DB::transaction(function () use ($tenantId, $branchId, $doctorId, $recordId, $data, $prescriptionData) {
            $record = MedicalRecord::where('tenant_id', $tenantId)
                ->where('id', $recordId)
                ->firstOrFail();

            $consultationNumber = $this->generateConsultationNumber($tenantId);

            $consultation = ClinicConsultation::create([
                'tenant_id' => $tenantId,
                'branch_id' => $branchId,
                'doctor_id' => $doctorId,
                'medical_record_id' => $record->id,
                'appointment_id' => $data['appointment_id'] ?? null,
                'consultation_number' => $consultationNumber,
                'reason_for_visit' => $data['reason_for_visit'],
                'blood_pressure' => $data['blood_pressure'] ?? null,
                'heart_rate' => $data['heart_rate'] ?? null,
                'respiratory_rate' => $data['respiratory_rate'] ?? null,
                'temperature' => $data['temperature'] ?? null,
                'weight_kg' => $data['weight_kg'] ?? null,
                'height_cm' => $data['height_cm'] ?? null,
                'physical_examination' => $data['physical_examination'] ?? null,
                'diagnosis' => $data['diagnosis'],
                'treatment_plan' => $data['treatment_plan'],
                'consultation_date' => Carbon::now(),
                'status' => 'completed',
            ]);

            // Crear receta digital si se envían medicamentos
            if (!empty($prescriptionData) && !empty($prescriptionData['medications'])) {
                $rxCode = $this->generatePrescriptionCode($tenantId);

                ClinicPrescription::create([
                    'tenant_id' => $tenantId,
                    'consultation_id' => $consultation->id,
                    'prescription_code' => $rxCode,
                    'medications' => $prescriptionData['medications'],
                    'general_recommendations' => $prescriptionData['general_recommendations'] ?? null,
                    'expires_at' => !empty($prescriptionData['expires_at'])
                        ? Carbon::parse($prescriptionData['expires_at'])
                        : Carbon::now()->addDays(30),
                ]);
            }

            // Si vino vinculada a una cita, marcar la cita como completed
            if (!empty($data['appointment_id'])) {
                $appointment = Appointment::where('tenant_id', $tenantId)
                    ->where('id', $data['appointment_id'])
                    ->first();

                if ($appointment) {
                    $appointment->update(['status' => 'completed']);
                }
            }

            return $consultation->load(['medicalRecord.customer', 'doctor', 'branch', 'prescription']);
        });
    }

    public function listConsultations(string $tenantId, ?int $recordId = null, ?int $doctorId = null): Collection
    {
        $query = ClinicConsultation::where('tenant_id', $tenantId)
            ->with(['medicalRecord.customer', 'doctor', 'branch', 'prescription']);

        if ($recordId) {
            $query->where('medical_record_id', $recordId);
        }

        if ($doctorId) {
            $query->where('doctor_id', $doctorId);
        }

        return $query->orderBy('consultation_date', 'desc')->get();
    }

    private function generateConsultationNumber(string $tenantId): string
    {
        $datePrefix = Carbon::now()->format('Ym');
        $count = ClinicConsultation::where('tenant_id', $tenantId)
            ->whereDate('created_at', Carbon::today())
            ->count() + 1;

        return sprintf('CONS-%s-%04d', $datePrefix, $count);
    }

    private function generatePrescriptionCode(string $tenantId): string
    {
        $datePrefix = Carbon::now()->format('Ym');
        $count = ClinicPrescription::where('tenant_id', $tenantId)
            ->whereDate('created_at', Carbon::today())
            ->count() + 1;

        return sprintf('RX-%s-%04d', $datePrefix, $count);
    }
}

