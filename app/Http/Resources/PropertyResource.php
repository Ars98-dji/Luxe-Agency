<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Property */
class PropertyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'slug' => $this->slug,
            'title' => $this->translate('title'),
            'description' => $this->translate('description'),
            'type' => $this->type,
            'transaction' => $this->transaction,
            'status' => $this->status,
            'price' => $this->price,
            'city' => $this->city,
            'district' => $this->district,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'surface' => $this->surface,
            'bedrooms' => $this->bedrooms,
            'bathrooms' => $this->bathrooms,
            'year_built' => $this->year_built,
            'furnished' => $this->furnished,
            'features' => $this->features ?? [],
            'is_featured' => $this->is_featured,
            'cover' => $this->whenLoaded('images', fn () => $this->coverUrl()),
            'images' => $this->whenLoaded('images', fn () => $this->images->map(fn ($i) => [
                'id' => $i->id,
                'url' => $i->url(),
            ])),
            'rooms' => RoomResource::collection($this->whenLoaded('rooms')),
            'rooms_count' => $this->whenCounted('rooms'),
            'has_tour' => $this->relationLoaded('rooms')
                ? $this->rooms->isNotEmpty()
                : $this->when(isset($this->rooms_count), fn () => $this->rooms_count > 0),
            'published_at' => $this->published_at?->toIso8601String(),
        ];
    }
}
