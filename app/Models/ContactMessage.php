<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOwner;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ContactMessage extends Model
{
    use BelongsToOwner;

    public const SUBJECTS = ['buy', 'rent', 'management', 'other'];

    protected $fillable = ['property_id', 'name', 'email', 'phone', 'subject', 'message', 'read_at'];

    protected function casts(): array
    {
        return ['read_at' => 'datetime'];
    }

    /** General enquiries (no property) are only visible to admins. */
    protected function applyOwnerConstraint(Builder $query, int $ownerId): Builder
    {
        return $query->whereHas('property', fn (Builder $q) => $q->where('owner_id', $ownerId));
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class)->withTrashed();
    }
}
