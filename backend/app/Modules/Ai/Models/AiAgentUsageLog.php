<?php

namespace App\Modules\Ai\Models;

use App\Modules\Tenants\Models\Tenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiAgentUsageLog extends Model
{
    protected $table = 'ai_agent_usage_logs';

    public $timestamps = false;

    protected $fillable = [
        'tenant_id',
        'agent_id',
        'channel',
        'provider',
        'model',
        'prompt_tokens',
        'completion_tokens',
        'total_tokens',
        'tools_invoked',
        'response_time_ms',
        'cost_estimated',
        'status',
        'created_at',
    ];

    protected $casts = [
        'tools_invoked' => 'array',
        'prompt_tokens' => 'integer',
        'completion_tokens' => 'integer',
        'total_tokens' => 'integer',
        'response_time_ms' => 'integer',
        'cost_estimated' => 'float',
        'created_at' => 'datetime',
    ];

    public function agent(): BelongsTo
    {
        return $this->belongsTo(AiAgent::class, 'agent_id');
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }
}

