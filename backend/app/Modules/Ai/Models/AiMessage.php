<?php

namespace App\Modules\Ai\Models;

use App\Core\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiMessage extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'ai_messages';

    protected $fillable = [
        'tenant_id',
        'conversation_id',
        'role',
        'content',
        'tokens',
        'tool_calls',
    ];

    protected $casts = [
        'tokens' => 'integer',
        'tool_calls' => 'array',
    ];

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(AiConversation::class, 'conversation_id');
    }
}

