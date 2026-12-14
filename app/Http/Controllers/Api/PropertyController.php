<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use App\Support\PropertyFilter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PropertyController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Property::published()->with('images')->withCount('rooms');

        $perPage = min(max((int) $request->query('per_page', 9), 1), 24);

        return PropertyResource::collection(
            PropertyFilter::apply($query, $request)->paginate($perPage)->withQueryString()
        );
    }

    /** Lightweight markers for the map view: every match, no pagination. */
    public function map(Request $request): JsonResponse
    {
        $properties = PropertyFilter::apply(Property::published(), $request)
            ->whereNotNull('latitude')
            ->limit(300)
            ->get(['id', 'slug', 'title', 'price', 'transaction', 'latitude', 'longitude']);

        return response()->json([
            'data' => $properties->map(fn (Property $p) => [
                'slug' => $p->slug,
                'title' => $p->translate('title'),
                'price' => $p->price,
                'transaction' => $p->transaction,
                'lat' => $p->latitude,
                'lng' => $p->longitude,
            ]),
        ]);
    }

    public function featured(): AnonymousResourceCollection
    {
        $properties = Property::published()
            ->where('status', 'available')
            ->with('images')
            ->withCount('rooms')
            ->orderByDesc('is_featured')
            ->latest('published_at')
            ->limit(6)
            ->get();

        return PropertyResource::collection($properties);
    }

    public function show(string $slug): PropertyResource
    {
        $property = Property::published()
            ->where('slug', $slug)
            ->with(['images', 'rooms'])
            ->firstOrFail();

        $property->increment('views_count');

        return new PropertyResource($property);
    }

    public function similar(string $slug): AnonymousResourceCollection
    {
        $property = Property::published()->where('slug', $slug)->firstOrFail();

        $similar = Property::published()
            ->whereKeyNot($property->id)
            ->where('transaction', $property->transaction)
            ->where(fn ($q) => $q->where('city', $property->city)->orWhere('type', $property->type))
            ->with('images')
            ->withCount('rooms')
            ->orderByRaw('ABS(CAST(price AS SIGNED) - ?)', [$property->price])
            ->limit(3)
            ->get();

        return PropertyResource::collection($similar);
    }

    /** Values used to build the search form. */
    public function meta(): JsonResponse
    {
        $published = Property::published();

        return response()->json([
            'cities' => (clone $published)->select('city')->selectRaw('COUNT(*) as total')
                ->groupBy('city')->orderByDesc('total')->get(),
            'types' => Property::TYPES,
            'features' => Property::FEATURES,
            'price' => [
                'rent' => (clone $published)->where('transaction', 'rent')->selectRaw('MIN(price) as min, MAX(price) as max')->first(),
                'sale' => (clone $published)->where('transaction', 'sale')->selectRaw('MIN(price) as min, MAX(price) as max')->first(),
            ],
            'stats' => [
                'properties' => (clone $published)->count(),
                'cities' => (clone $published)->distinct('city')->count('city'),
                'with_tour' => (clone $published)->has('rooms')->count(),
            ],
        ]);
    }
}
