<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Room extends Model
{
    use HasTranslations;

    public const TYPES = ['living', 'bedroom', 'kitchen', 'bathroom', 'office', 'dining'];
    public const FLOORS = ['wood', 'tile', 'marble', 'concrete'];
    public const WALLS = ['n', 's', 'e', 'w'];

    protected $fillable = [
        'property_id', 'name', 'type', 'width', 'length', 'height',
        'floor', 'wall_color', 'window_wall', 'position',
    ];

    protected function casts(): array
    {
        return [
            'name' => 'array',
            'width' => 'float',
            'length' => 'float',
            'height' => 'float',
        ];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }
}
