<?php

namespace App\Modules\Clinic\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClinicPrescription extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'clinic_prescriptions';

    protected $fillable = [
        'tenant_id',
        'consultation_id',
        'prescription_code',
        'medications',
        'general_recommendations',
        'expires_at',
    ];

    protected $casts = [
        'medications' => 'array',
        'expires_at' => 'datetime',
    ];

    public function consultation(): BelongsTo
    {
        return $this->belongsTo(ClinicConsultation::class, 'consultation_id');
    }
}

