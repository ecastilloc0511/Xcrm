<?php

namespace App\Modules\Integrations\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantIntegrationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'provider_id' => $this->provider_id,
            'provider_code' => $this->provider?->code,
            'provider_name' => $this->provider?->name,
            'provider_category' => $this->provider?->category,
            'provider_icon' => $this->provider?->icon,
            'name' => $this->name,
            'status' => $this->status,
            'metadata' => $this->metadata ?? [],
            'last_sync_at' => $this->last_sync_at?->toISOString(),
            'last_error' => $this->last_error,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

