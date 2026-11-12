<?php

namespace App\Core\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class WebWidget extends Model
{
    use HasFactory;

    protected $table = 'web_widgets';

    protected $fillable = [
        'tenant_id',
        'widget_key',
        'name',
        'title',
        'subtitle',
        'welcome_message',
        'avatar_url',
        'primary_color',
        'position',
        'theme_mode',
        'allowed_domains',
        'require_contact_info',
        'is_active',
        'total_conversations',
        'total_messages',
    ];

    protected $casts = [
        'allowed_domains' => 'array',
        'require_contact_info' => 'boolean',
        'is_active' => 'boolean',
        'total_conversations' => 'integer',
        'total_messages' => 'integer',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($widget) {
            if (empty($widget->widget_key)) {
                $widget->widget_key = 'wid_' . Str::random(32);
            }
        });
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(WebWidgetSession::class, 'widget_id');
    }
}

