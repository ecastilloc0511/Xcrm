<?php

namespace App\Modules\Crm\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OpportunityResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'code' => $this->code,
            'name' => $this->name,
            'customer_id' => $this->customer_id,
            'customer' => $this->whenLoaded('customer', fn () => [
                'id' => $this->customer->id,
                'name' => $this->customer->name,
                'commercial_name' => $this->customer->commercial_name,
                'tax_id' => $this->customer->tax_id,
                'email' => $this->customer->email,
                'phone' => $this->customer->phone,
            ]),
            'lead_id' => $this->lead_id,
            'lead' => $this->whenLoaded('lead', fn () => [
                'id' => $this->lead->id,
                'code' => $this->lead->code,
                'title' => $this->lead->title,
            ]),
            'pipeline_id' => $this->pipeline_id,
            'pipeline' => $this->whenLoaded('pipeline', fn () => [
                'id' => $this->pipeline->id,
                'name' => $this->pipeline->name,
            ]),
            'pipeline_stage_id' => $this->pipeline_stage_id,
            'stage' => $this->whenLoaded('stage', fn () => [
                'id' => $this->stage->id,
                'name' => $this->stage->name,
                'probability' => $this->stage->probability,
                'color' => $this->stage->color,
                'is_won' => $this->stage->is_won,
                'is_lost' => $this->stage->is_lost,
            ]),
            'assigned_user_id' => $this->assigned_user_id,
            'assigned_user' => $this->whenLoaded('assignedUser', fn () => [
                'id' => $this->assignedUser->id,
                'name' => $this->assignedUser->name,
                'email' => $this->assignedUser->email,
            ]),
            'amount' => (float) $this->amount,
            'currency' => $this->currency,
            'probability' => (int) $this->probability,
            'expected_close_date' => $this->expected_close_date?->format('Y-m-d'),
            'status' => $this->status,
            'won_at' => $this->won_at?->toISOString(),
            'lost_at' => $this->lost_at?->toISOString(),
            'lost_reason' => $this->lost_reason,
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

