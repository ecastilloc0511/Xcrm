<?php

namespace App\Modules\Crm\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PipelineStageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'pipeline_id' => $this->pipeline_id,
            'name' => $this->name,
            'order' => $this->order,
            'probability' => $this->probability,
            'color' => $this->color,
            'is_won' => (bool) $this->is_won,
            'is_lost' => (bool) $this->is_lost,
        ];
    }
}

