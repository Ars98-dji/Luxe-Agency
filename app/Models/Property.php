<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOwner;
use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Property extends Model
{
    use BelongsToOwner, HasFactory, HasTranslations, SoftDeletes;

    public const TYPES = ['villa', 'apartment', 'house', 'studio', 'office', 'land'];
    public const TRANSACTIONS = ['rent', 'sale'];
    public const STATUSES = ['draft', 'available', 'rented', 'sold'];
    public const FEATURES = [
        'pool', 'garden', 'parking', 'security', 'generator', 'air_conditioning',
        'water_tank', 'terrace', 'sea_view', 'elevator', 'gym', 'fitted_kitchen',
    ];

    protected $fillable = [
        'owner_id', 'reference', 'slug', 'title', 'description', 'type', 'transaction', 'status',
        'price', 'city', 'district', 'address', 'latitude', 'longitude', 'surface', 'bedrooms',
        'bathrooms', 'year_built', 'furnished', 'features', 'is_featured', 'published_at',
    ];

    protected function casts(): array
    {
        return [
            'title' => 'array',
            'description' => 'array',
            'features' => 'array',
            'furnished' => 'boolean',
            'is_featured' => 'boolean',
            'price' => 'integer',
            'latitude' => 'float',
            'longitude' => 'float',
            'published_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Property $property) {
            $property->reference ??= self::nextReference();
            $property->slug ??= self::uniqueSlug($property->title['fr'] ?? $property->reference);
        });
    }

    public static function nextReference(): string
    {
        $last = static::withTrashed()->max('id') ?? 0;

        return sprintf('LA-%04d', $last + 1);
    }

    public static function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'bien';
        $slug = $base;
        $i = 2;
        while (static::withTrashed()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$i}";
            $i++;
        }

        return $slug;
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function images(): HasMany
    {
        return $this->hasMany(PropertyImage::class)->orderBy('position');
    }

    public function rooms(): HasMany
    {
        return $this->hasMany(Room::class)->orderBy('position');
    }

    public function leases(): HasMany
    {
        return $this->hasMany(Lease::class);
    }

    public function activeLease(): HasOne
    {
        return $this->hasOne(Lease::class)->where('status', Lease::STATUS_ACTIVE)->latestOfMany('start_date');
    }

    public function visitRequests(): HasMany
    {
        return $this->hasMany(VisitRequest::class);
    }

    public function maintenanceTickets(): HasMany
    {
        return $this->hasMany(MaintenanceTicket::class);
    }

    /** Listings shown on the public site. */
    public function scopePublished(Builder $query): Builder
    {
        return $query->whereNotNull('published_at')->where('status', '!=', 'draft');
    }

    public function coverUrl(): ?string
    {
        return $this->images->first()?->url();
    }
}
