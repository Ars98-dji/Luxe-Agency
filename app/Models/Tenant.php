<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOwner;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Tenant extends Model
{
    use BelongsToOwner;

    protected $fillable = ['owner_id', 'full_name', 'email', 'phone', 'profession', 'id_number', 'notes'];

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function leases(): HasMany
    {
        return $this->hasMany(Lease::class);
    }
}
