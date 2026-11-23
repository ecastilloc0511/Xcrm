<?php

namespace App\Modules\Fiscal\Models;

use App\Core\Models\Tenant;
use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CompanyFelConfig extends Model
{
    use HasFactory, HasUuids, BelongsToTenant;

    protected $table = 'company_fel_configs';

    protected $fillable = [
        'tenant_id',
        'environment',
        'infile_signing_url',
        'infile_certifying_url',
        'infile_prefijo_ws',
        'infile_llave_firma',
        'infile_llave_api',
        'nit_emisor',
        'nombre_emisor',
        'nombre_comercial',
        'afiliacion_iva',
        'codigo_establecimiento',
        'correo_emisor',
        'direccion',
        'codigo_postal',
        'municipio',
        'departamento',
        'pais',
        'frases_config',
        'is_active',
    ];

    protected $casts = [
        'infile_llave_firma' => 'encrypted',
        'infile_llave_api' => 'encrypted',
        'frases_config' => 'array',
        'is_active' => 'boolean',
    ];

    protected $hidden = [
        'infile_llave_firma',
        'infile_llave_api',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function isProduction(): bool
    {
        return $this->environment === 'production';
    }

    public function isSandbox(): bool
    {
        return $this->environment === 'sandbox';
    }

    public function isPequenoContribuyente(): bool
    {
        return strtoupper($this->afiliacion_iva ?? 'GEN') === 'PEQ';
    }

    public function getSigningUrl(): string
    {
        return $this->infile_signing_url ?: 'https://feel.com.gt';
    }

    public function getCertifyingUrl(): string
    {
        return $this->infile_certifying_url ?: 'https://feel.com.gt';
    }
}
