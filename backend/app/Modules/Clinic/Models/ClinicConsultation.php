<?php

namespace App\Modules\Clinic\Models;

use App\Core\Models\Branch;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use App\Modules\Appointments\Models\Appointment;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ClinicConsultation extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'clinic_consultations';

    protected $fillable = [
        'tenant_id',
        'branch_id',
        'doctor_id',
        'medical_record_id',
        'appointment_id',
        'consultation_number',
        'reason_for_visit',
        'blood_pressure',
        'heart_rate',
        'respiratory_rate',
        'temperature',
        'weight_kg',
        'height_cm',
        'physical_examination',
        'diagnosis',
        'treatment_plan',
        'consultation_date',
        'status',
    ];

    protected $casts = [
        'heart_rate' => 'integer',
        'respiratory_rate' => 'integer',
        'temperature' => 'decimal:1',
        'weight_kg' => 'decimal:2',
        'height_cm' => 'decimal:2',
        'consultation_date' => 'datetime',
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    public function medicalRecord(): BelongsTo
    {
        return $this->belongsTo(MedicalRecord::class, 'medical_record_id');
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class, 'appointment_id');
    }

    public function prescription(): HasOne
    {
        return $this->hasOne(ClinicPrescription::class, 'consultation_id');
    }
}

