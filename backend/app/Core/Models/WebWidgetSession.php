<?php

namespace App\Core\Models;

use App\Modules\Crm\Models\Customer;
use App\Modules\Crm\Models\Lead;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WebWidgetSession extends Model
{
    use HasFactory;

    protected $table = 'web_widget_sessions';

    protected $fillable = [
        'widget_id',
        'tenant_id',
        'session_token',
        'visitor_ip',
        'visitor_origin',
        'visitor_name',
        'visitor_email',
        'visitor_phone',
        'customer_id',
        'lead_id',
        'status',
        'last_activity_at',
    ];

    protected $casts = [
        'last_activity_at' => 'datetime',
    ];

    public function widget(): BelongsTo
    {
        return $this->belongsTo(WebWidget::class, 'widget_id');
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(WebWidgetMessage::class, 'session_id');
    }
}

