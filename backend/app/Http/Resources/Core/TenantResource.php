<?php

namespace App\Http\Resources\Core;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TenantResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->slug,
            'commercial_name' => $this->commercial_name,
            'legal_name' => $this->legal_name,
            'tax_id' => $this->tax_id,
            'custom_domain' => $this->custom_domain,
            'status' => $this->status,
            'currency' => $this->currency,
            'timezone' => $this->timezone,
            'settings' => $this->settings,
            'trial_ends_at' => $this->trial_ends_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

