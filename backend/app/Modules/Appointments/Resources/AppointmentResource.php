<?php

namespace App\Modules\Appointments\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AppointmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'branch_id' => $this->branch_id,
            'branch_name' => $this->branch?->name,
            'customer_id' => $this->customer_id,
            'customer_name' => $this->customer?->name,
            'customer_phone' => $this->customer?->phone,
            'user_id' => $this->user_id,
            'specialist_name' => $this->specialist?->name,
            'product_id' => $this->product_id,
            'service_name' => $this->service?->name,
            'title' => $this->title,
            'start_time' => $this->start_time?->toISOString(),
            'end_time' => $this->end_time?->toISOString(),
            'status' => $this->status,
            'price' => (float) $this->price,
            'notes' => $this->notes,
            'cancellation_reason' => $this->cancellation_reason,
            'reminder_sent_at' => $this->reminder_sent_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

