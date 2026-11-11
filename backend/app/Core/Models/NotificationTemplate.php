<?php

namespace App\Core\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationTemplate extends Model
{
    use HasFactory;

    protected $table = 'notification_templates';

    protected $fillable = [
        'tenant_id',
        'code',
        'name',
        'channel',
        'category',
        'subject',
        'body_html',
        'body_text',
        'available_variables',
        'is_active',
        'version',
    ];

    protected $casts = [
        'available_variables' => 'array',
        'is_active' => 'boolean',
        'version' => 'integer',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function isSystemTemplate(): bool
    {
        return is_null($this->tenant_id);
    }
}

