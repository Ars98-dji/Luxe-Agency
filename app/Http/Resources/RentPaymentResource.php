<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\RentPayment */
class RentPaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'period' => $this->period->format('Y-m'),
            'due_date' => $this->due_date->toDateString(),
            'amount_due' => $this->amount_due,
            'amount_paid' => $this->amount_paid,
            'balance' => $this->balance(),
            'paid_at' => $this->paid_at?->toDateString(),
            'method' => $this->method,
            'receipt_number' => $this->receipt_number,
            'status' => $this->status(),
            'lease' => new LeaseResource($this->whenLoaded('lease')),
        ];
    }
}
