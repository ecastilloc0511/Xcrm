<?php

namespace App\Core\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WebWidgetResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'widget_key' => $this->widget_key,
            'name' => $this->name,
            'title' => $this->title,
            'subtitle' => $this->subtitle,
            'welcome_message' => $this->welcome_message,
            'avatar_url' => $this->avatar_url,
            'primary_color' => $this->primary_color,
            'position' => $this->position,
            'theme_mode' => $this->theme_mode,
            'allowed_domains' => $this->allowed_domains ?? [],
            'require_contact_info' => (bool) $this->require_contact_info,
            'is_active' => (bool) $this->is_active,
            'total_conversations' => (int) $this->total_conversations,
            'total_messages' => (int) $this->total_messages,
            'embed_script' => sprintf(
                '<script src="%s/widget.js" data-widget-key="%s" async></script>',
                config('app.url', 'http://localhost:8000'),
                $this->widget_key
            ),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}

