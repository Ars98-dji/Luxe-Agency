<?php

namespace App\Support;

use App\Models\Property;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/** Applies the public search filters, shared by the list and map endpoints. */
class PropertyFilter
{
    public const SORTS = ['newest', 'price_asc', 'price_desc', 'surface_desc'];

    public static function apply(Builder $query, Request $request): Builder
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'city' => ['nullable', 'string', 'max:80'],
            'type' => ['nullable', 'in:'.implode(',', Property::TYPES)],
            'transaction' => ['nullable', 'in:'.implode(',', Property::TRANSACTIONS)],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
            'bedrooms' => ['nullable', 'integer', 'min:0', 'max:20'],
            'min_surface' => ['nullable', 'integer', 'min:0'],
            'features' => ['nullable', 'array'],
            'features.*' => ['in:'.implode(',', Property::FEATURES)],
            'has_tour' => ['nullable', 'boolean'],
            'sort' => ['nullable', 'in:'.implode(',', self::SORTS)],
        ]);

        $query
            ->when($data['q'] ?? null, function (Builder $q, string $term) {
                $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $term).'%';
                $q->where(fn (Builder $w) => $w
                    ->where('title', 'like', $like)
                    ->orWhere('district', 'like', $like)
                    ->orWhere('city', 'like', $like)
                    ->orWhere('reference', 'like', $like));
            })
            ->when($data['city'] ?? null, fn (Builder $q, $v) => $q->where('city', $v))
            ->when($data['type'] ?? null, fn (Builder $q, $v) => $q->where('type', $v))
            ->when($data['transaction'] ?? null, fn (Builder $q, $v) => $q->where('transaction', $v))
            ->when($data['min_price'] ?? null, fn (Builder $q, $v) => $q->where('price', '>=', $v))
            ->when($data['max_price'] ?? null, fn (Builder $q, $v) => $q->where('price', '<=', $v))
            ->when($data['bedrooms'] ?? null, fn (Builder $q, $v) => $q->where('bedrooms', '>=', $v))
            ->when($data['min_surface'] ?? null, fn (Builder $q, $v) => $q->where('surface', '>=', $v))
            ->when($request->boolean('has_tour'), fn (Builder $q) => $q->has('rooms'));

        foreach ($data['features'] ?? [] as $feature) {
            $query->whereJsonContains('features', $feature);
        }

        return match ($data['sort'] ?? 'newest') {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            'surface_desc' => $query->orderByDesc('surface'),
            default => $query->orderByDesc('is_featured')->orderByDesc('published_at'),
        };
    }
}
