<?php

namespace App\Modules\Comms\Models;

use App\Core\Traits\BelongsToTenant;
use App\Modules\Crm\Models\Customer;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class WhatsAppConversation extends Model
{
    use HasFactory, BelongsToTenant;

    protected $table = 'whatsapp_conversations';

    protected $fillable = [
        'tenant_id',
        'customer_id',
        'contact_phone',
        'contact_name',
        'last_message_at',
        'last_message_preview',
        'unread_count',
        'status',
    ];

    protected $casts = [
        'last_message_at' => 'datetime',
        'unread_count' => 'integer',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'customer_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(WhatsAppMessage::class, 'conversation_id');
    }
}
