<?php

namespace App\Core\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WebWidgetMessage extends Model
{
    use HasFactory;

    protected $table = 'web_widget_messages';

    protected $fillable = [
        'session_id',
        'sender_type',
        'sender_name',
        'message',
        'metadata',
    ];

    protected $casts = [
        'metadata' => 'array',
    ];

    public function session(): BelongsTo
    {
        return $this->belongsTo(WebWidgetSession::class, 'session_id');
    }
}

