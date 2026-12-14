<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Lease */
class LeaseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'start_date' => $this->start_date->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'monthly_rent' => $this->monthly_rent,
            'deposit' => $this->deposit,
            'payment_day' => $this->payment_day,
            'property' => $this->whenLoaded('property', fn () => [
                'id' => $this->property->id,
                'reference' => $this->property->reference,
                'title' => $this->property->translate('title'),
                'city' => $this->property->city,
            ]),
            'tenant' => $this->whenLoaded('tenant', fn () => [
                'id' => $this->tenant->id,
                'full_name' => $this->tenant->full_name,
                'phone' => $this->tenant->phone,
            ]),
            'balance' => $this->when(isset($this->unpaid_total), fn () => (int) $this->unpaid_total),
        ];
    }
}
