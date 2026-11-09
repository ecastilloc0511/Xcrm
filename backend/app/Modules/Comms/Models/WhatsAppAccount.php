<?php

namespace App\Modules\Comms\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WhatsAppAccount extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'whatsapp_accounts';

    protected $fillable = [
        'tenant_id',
        'phone_number_id',
        'waba_id',
        'display_phone_number',
        'access_token',
        'webhook_verify_token',
        'status',
        'is_default',
    ];

    protected $casts = [
        'is_default' => 'boolean',
    ];

    protected $hidden = [
        'access_token',
    ];
}
