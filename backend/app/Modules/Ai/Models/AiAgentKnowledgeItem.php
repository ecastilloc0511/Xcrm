<?php

namespace App\Modules\Ai\Models;

use App\Modules\Tenants\Models\Tenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiAgentKnowledgeItem extends Model
{
    protected $table = 'ai_agent_knowledge_items';

    protected $fillable = [
        'agent_id',
        'tenant_id',
        'title',
        'type',
        'content',
        'tags',
        'is_active',
    ];

    protected $casts = [
        'tags' => 'array',
        'is_active' => 'boolean',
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

