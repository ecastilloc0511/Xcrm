<?php

namespace App\Modules\Clinic\Models;

use App\Core\Traits\BelongsToTenant;
use App\Modules\Crm\Models\Customer;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MedicalRecord extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'clinic_medical_records';

    protected $fillable = [
        'tenant_id',
        'customer_id',
        'record_number',
        'blood_type',
        'allergies',
        'pathological_history',
        'family_history',
        'emergency_contact_name',
        'emergency_contact_phone',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(ClinicConsultation::class, 'medical_record_id');
    }
}

