<?php

namespace App\Modules\Fiscal\Models;

use App\Core\Models\Tenant;
use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FelDocument extends Model
{
    use HasFactory, HasUuids, BelongsToTenant;

    protected $table = 'fel_documents';

    protected $fillable = [
        'tenant_id',
        'invoice_id',
        'user_id',
        'tipo_dte',
        'estado',
        'internal_code',
        'uuid_autorizacion',
        'serie',
        'numero_dte',
        'fecha_emision',
        'fecha_certificacion',
        'fecha_anulacion',
        'motivo_anulacion',
        'numero_acceso_contingencia',
        'receiver_tax_id',
        'receiver_name',
        'receiver_email',
        'receiver_address',
        'currency',
        'subtotal',
        'discount_total',
        'tax_total',
        'total',
        'items_data',
        'complemento_data',
        'xml_unsigned',
        'xml_signed',
        'xml_certified',
        'xml_path',
        'error_log',
        'raw_certifier_response',
    ];

    protected $casts = [
        'fecha_emision' => 'datetime',
        'fecha_certificacion' => 'datetime',
        'fecha_anulacion' => 'datetime',
        'subtotal' => 'float',
        'discount_total' => 'float',
        'tax_total' => 'float',
        'total' => 'float',
        'items_data' => 'array',
        'complemento_data' => 'array',
        'error_log' => 'array',
        'raw_certifier_response' => 'array',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class, 'invoice_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function isCertified(): bool
    {
        return $this->estado === 'certified';
    }

    public function isDraft(): bool
    {
        return $this->estado === 'draft';
    }

    public function isCancelled(): bool
    {
        return $this->estado === 'cancelled';
    }

    public function isContingency(): bool
    {
        return $this->estado === 'contingency';
    }

    public function isError(): bool
    {
        return $this->estado === 'error';
    }
}
