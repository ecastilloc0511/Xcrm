<?php

namespace App\Modules\Crm\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'code' => $this->code,
            'name' => $this->name,
            'commercial_name' => $this->commercial_name,
            'tax_id' => $this->tax_id,
            'email' => $this->email,
            'phone' => $this->phone,
            'address' => $this->address,
            'department' => $this->department,
            'municipality' => $this->municipality,
            'type' => $this->type,
            'status' => $this->status,
            'credit_limit' => (float) $this->credit_limit,
            'tags' => $this->tags ?? [],
            'notes' => $this->notes,
            'contacts' => ContactResource::collection($this->whenLoaded('contacts')),
            'primary_contact' => new ContactResource($this->whenLoaded('primaryContact')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}

