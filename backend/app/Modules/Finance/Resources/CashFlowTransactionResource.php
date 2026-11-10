<?php

namespace App\Modules\Finance\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CashFlowTransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'bank_account_id' => $this->bank_account_id,
            'bank_account_name' => $this->bankAccount?->name ?? 'N/A',
            'bank_name' => $this->bankAccount?->bank_name ?? 'N/A',
            'type' => $this->type,
            'amount' => (float) $this->amount,
            'currency' => $this->currency,
            'payment_method' => $this->payment_method,
            'reference_number' => $this->reference_number,
            'category' => $this->category,
            'receivable_id' => $this->receivable_id,
            'payable_id' => $this->payable_id,
            'description' => $this->description,
            'transaction_date' => $this->transaction_date?->toISOString(),
            'created_by' => $this->created_by,
            'creator_name' => $this->creator?->name ?? 'Sistema',
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}

