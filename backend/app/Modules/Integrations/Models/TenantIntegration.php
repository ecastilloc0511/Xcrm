<?php

namespace App\Modules\Integrations\Models;

use App\Core\Traits\BelongsToTenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Crypt;

class TenantIntegration extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'tenant_integrations';

    protected $fillable = [
        'tenant_id',
        'provider_id',
        'name',
        'status',
        'encrypted_credentials',
        'metadata',
        'last_sync_at',
        'last_error',
        'created_by',
    ];

    protected $hidden = [
        'encrypted_credentials',
    ];

    protected $casts = [
        'metadata' => 'array',
        'last_sync_at' => 'datetime',
    ];

    public function provider(): BelongsTo
    {
        return $this->belongsTo(IntegrationProvider::class, 'provider_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Establecer credenciales cifrándolas simétricamente.
     */
    public function setCredentials(array $credentials): void
    {
        $this->attributes['encrypted_credentials'] = Crypt::encryptString(json_encode($credentials));
    }

    /**
     * Obtener credenciales descifradas de manera segura en el backend.
     */
    public function getDecryptedCredentials(): array
    {
        if (empty($this->encrypted_credentials)) {
            return [];
        }

        try {
            return json_decode(Crypt::decryptString($this->encrypted_credentials), true) ?? [];
        } catch (\Throwable) {
            return [];
        }
    }
}

