<?php

namespace App\Modules\Comms\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WhatsAppTemplate extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'whatsapp_templates';

    protected $fillable = [
        'tenant_id',
        'name',
        'category',
        'language',
        'body_text',
        'variables_sample',
        'status',
        'meta_template_id',
    ];

    protected $casts = [
        'variables_sample' => 'array',
    ];
}
