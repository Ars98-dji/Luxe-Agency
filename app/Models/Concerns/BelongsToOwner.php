<?php

namespace App\Models\Concerns;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

/**
 * Restricts a query to the records a user is allowed to manage.
 * Admins see everything; owners only see what is attached to them.
 */
trait BelongsToOwner
{
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->isAdmin()) {
            return $query;
        }

        return $this->applyOwnerConstraint($query, $user->id);
    }

    protected function applyOwnerConstraint(Builder $query, int $ownerId): Builder
    {
        return $query->where($query->qualifyColumn('owner_id'), $ownerId);
    }
}
