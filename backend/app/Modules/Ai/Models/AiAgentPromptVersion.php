<?php

namespace App\Modules\Ai\Models;

use App\Core\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiAgentPromptVersion extends Model
{
    use HasFactory;

    protected $table = 'ai_agent_prompt_versions';

    protected $fillable = [
        'agent_id',
        'tenant_id',
        'version',
        'system_prompt',
        'change_summary',
        'is_published',
        'published_by',
    ];

    protected $casts = [
        'version' => 'integer',
        'is_published' => 'boolean',
    ];

    public function agent(): BelongsTo
    {
        return $this->belongsTo(AiAgent::class, 'agent_id');
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id');
    }

    public function publisher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }
}

