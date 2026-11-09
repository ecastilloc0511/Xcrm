<?php

namespace App\Modules\Comms\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WhatsAppConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'customer_id' => $this->customer_id,
            'customer_name' => $this->customer?->name,
            'contact_phone' => $this->contact_phone,
            'contact_name' => $this->contact_name,
            'last_message_at' => $this->last_message_at?->toISOString(),
            'last_message_preview' => $this->last_message_preview,
            'unread_count' => (int) $this->unread_count,
            'status' => $this->status,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
