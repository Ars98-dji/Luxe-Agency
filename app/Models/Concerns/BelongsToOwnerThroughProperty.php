<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;

/** Ownership is inherited from the related property. */
trait BelongsToOwnerThroughProperty
{
    use BelongsToOwner;

    protected function applyOwnerConstraint(Builder $query, int $ownerId): Builder
    {
        return $query->whereHas('property', fn (Builder $q) => $q->where('owner_id', $ownerId));
    }
}
