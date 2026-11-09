<?php

namespace App\Modules\Comms\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WhatsAppMessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'conversation_id' => $this->conversation_id,
            'user_id' => $this->user_id,
            'user_name' => $this->user?->name,
            'direction' => $this->direction,
            'message_type' => $this->message_type,
            'body' => $this->body,
            'meta_message_id' => $this->meta_message_id,
            'status' => $this->status,
            'metadata' => $this->metadata,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
