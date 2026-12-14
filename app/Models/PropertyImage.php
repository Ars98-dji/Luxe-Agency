<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class PropertyImage extends Model
{
    protected $fillable = ['property_id', 'path', 'position', 'is_seed'];

    protected function casts(): array
    {
        return ['is_seed' => 'boolean'];
    }

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /** Seed images are remote URLs; uploads live in public/uploads (no symlink needed on shared hosting). */
    public function url(): string
    {
        return Str::startsWith($this->path, ['http://', 'https://'])
            ? $this->path
            : asset('uploads/'.$this->path);
    }
}
