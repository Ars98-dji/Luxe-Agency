<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** Adds the editable bilingual fields and management data for the dashboard. */
class OwnerPropertyResource extends PropertyResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'title_i18n' => $this->title,
            'description_i18n' => $this->description,
            'address' => $this->address,
            'views_count' => $this->views_count,
            'is_published' => $this->published_at !== null,
            'owner' => $this->whenLoaded('owner', fn () => ['id' => $this->owner->id, 'name' => $this->owner->name]),
            'active_lease' => $this->whenLoaded('activeLease', fn () => $this->activeLease ? [
                'id' => $this->activeLease->id,
                'tenant' => $this->activeLease->tenant?->full_name,
                'monthly_rent' => $this->activeLease->monthly_rent,
            ] : null),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
