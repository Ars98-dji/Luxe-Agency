<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Room */
class RoomResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->translate('name'),
            'name_i18n' => $this->name,
            'type' => $this->type,
            'width' => $this->width,
            'length' => $this->length,
            'height' => $this->height,
            'floor' => $this->floor,
            'wall_color' => $this->wall_color,
            'window_wall' => $this->window_wall,
        ];
    }
}
