<?php

namespace App\Modules\Integrations\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class IntegrationProviderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'category' => $this->category,
            'description' => $this->description,
            'icon' => $this->icon,
            'auth_type' => $this->auth_type,
            'required_permissions' => $this->required_permissions ?? [],
            'supported_capabilities' => $this->supported_capabilities ?? [],
            'status' => $this->status,
        ];
    }
}

