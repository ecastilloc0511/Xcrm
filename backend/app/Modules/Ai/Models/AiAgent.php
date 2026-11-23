<?php

namespace App\Modules\Ai\Models;

use App\Core\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class AiAgent extends Model
{
    use HasFactory;

    protected $table = 'ai_agents';

    protected $fillable = [
        'tenant_id',
        'name',
        'description',
        'provider',
        'model',
        'language',
        'communication_style',
        'temperature',
        'max_tokens',
        'welcome_message',
        'error_message',
        'operating_hours',
        'allowed_tools',
        'channels',
        'is_active',
        'is_default',
    ];

    protected $casts = [
        'temperature' => 'decimal:2',
        'max_tokens' => 'integer',
        'operating_hours' => 'array',
        'allowed_tools' => 'array',
        'channels' => 'array',
        'is_active' => 'boolean',
        'is_default' => 'boolean',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function promptVersions(): HasMany
    {
        return $this->hasMany(AiAgentPromptVersion::class, 'agent_id');
    }

    public function latestPrompt(): HasOne
    {
        return $this->hasOne(AiAgentPromptVersion::class, 'agent_id')->latestOfMany('version');
    }

    public function publishedPrompt(): HasOne
    {
        return $this->hasOne(AiAgentPromptVersion::class, 'agent_id')->where('is_published', true)->latestOfMany('version');
    }

    public function knowledgeItems(): HasMany
    {
        return $this->hasMany(AiAgentKnowledgeItem::class, 'agent_id');
    }

    public function usageLogs(): HasMany
    {
        return $this->hasMany(AiAgentUsageLog::class, 'agent_id');
    }
}

