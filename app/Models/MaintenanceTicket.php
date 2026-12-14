<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOwnerThroughProperty;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MaintenanceTicket extends Model
{
    use BelongsToOwnerThroughProperty;

    public const PRIORITIES = ['low', 'normal', 'urgent'];
    public const STATUSES = ['open', 'in_progress', 'resolved'];

    protected $fillable = ['property_id', 'title', 'description', 'priority', 'status', 'cost', 'resolved_at'];

    protected function casts(): array
    {
        return ['resolved_at' => 'datetime', 'cost' => 'integer'];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class)->withTrashed();
    }
}
