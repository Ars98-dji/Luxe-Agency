<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOwnerThroughProperty;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class VisitRequest extends Model
{
    use BelongsToOwnerThroughProperty;

    public const SLOTS = ['morning', 'afternoon', 'evening'];
    public const MODES = ['onsite', 'video'];
    public const STATUSES = ['pending', 'confirmed', 'declined', 'done'];

    protected $fillable = [
        'property_id', 'name', 'email', 'phone', 'preferred_date',
        'time_slot', 'mode', 'message', 'status',
    ];

    protected function casts(): array
    {
        return ['preferred_date' => 'date'];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class)->withTrashed();
    }
}
