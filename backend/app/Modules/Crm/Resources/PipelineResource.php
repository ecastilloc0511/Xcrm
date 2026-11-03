<?php

namespace App\Modules\Crm\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PipelineResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'is_default' => (bool) $this->is_default,
            'status' => $this->status,
            'stages' => PipelineStageResource::collection($this->whenLoaded('stages')),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

