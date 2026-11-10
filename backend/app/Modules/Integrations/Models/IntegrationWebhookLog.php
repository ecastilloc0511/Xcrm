<?php

namespace App\Modules\Integrations\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class IntegrationWebhookLog extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'integration_webhook_logs';

    protected $fillable = [
        'tenant_id',
        'provider_code',
        'event_type',
        'payload',
        'status',
        'error_message',
    ];

    protected $casts = [
        'payload' => 'array',
    ];
}

