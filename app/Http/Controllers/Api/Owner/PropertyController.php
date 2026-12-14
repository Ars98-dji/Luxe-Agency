<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Http\Resources\OwnerPropertyResource;
use App\Models\Property;
use App\Models\Room;
use App\Support\ImageStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PropertyController extends Controller
{
    private const MAX_IMAGES = 12;

    public function index(Request $request): AnonymousResourceCollection
    {
        $properties = Property::visibleTo($request->user())
            ->with(['images', 'owner:id,name', 'activeLease.tenant:id,full_name'])
            ->withCount('rooms')
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->when($request->query('transaction'), fn ($q, $t) => $q->where('transaction', $t))
            ->when($request->query('q'), fn ($q, $term) => $q->where(fn ($w) => $w
                ->where('title', 'like', "%{$term}%")
                ->orWhere('reference', 'like', "%{$term}%")
                ->orWhere('city', 'like', "%{$term}%")))
            ->latest()
            ->paginate(12)
            ->withQueryString();

        return OwnerPropertyResource::collection($properties);
    }

    public function options(Request $request): JsonResponse
    {
        return response()->json(
            Property::visibleTo($request->user())
                ->orderBy('reference')
                ->get(['id', 'reference', 'title', 'transaction', 'price', 'status'])
                ->map(fn (Property $p) => [
                    'id' => $p->id,
                    'label' => $p->reference.' · '.$p->translate('title'),
                    'transaction' => $p->transaction,
                    'price' => $p->price,
                    'status' => $p->status,
                ])
        );
    }

    public function show(Request $request, int $id): OwnerPropertyResource
    {
        $property = Property::visibleTo($request->user())
            ->with(['images', 'rooms', 'owner:id,name', 'activeLease.tenant:id,full_name'])
            ->findOrFail($id);

        return new OwnerPropertyResource($property);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);

        $property = Property::create([
            ...$data,
            'owner_id' => $request->user()->id,
            'published_at' => $request->boolean('is_published') ? now() : null,
        ]);

        return (new OwnerPropertyResource($property->load('images', 'rooms')))
            ->response()->setStatusCode(201);
    }

    public function update(Request $request, int $id): OwnerPropertyResource
    {
        $property = Property::visibleTo($request->user())->findOrFail($id);
        $data = $this->validated($request);

        $property->fill($data);
        if ($request->has('is_published')) {
            $property->published_at = $request->boolean('is_published')
                ? ($property->published_at ?? now())
                : null;
        }
        $property->save();

        return new OwnerPropertyResource($property->load('images', 'rooms'));
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        Property::visibleTo($request->user())->findOrFail($id)->delete();

        return response()->json(null, 204);
    }

    public function uploadImages(Request $request, int $id): OwnerPropertyResource
    {
        $property = Property::visibleTo($request->user())->withCount('images')->findOrFail($id);
        $remaining = self::MAX_IMAGES - $property->images_count;

        $request->validate([
            'images' => ['required', 'array', 'min:1', 'max:'.max($remaining, 0)],
            'images.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $position = (int) $property->images()->max('position');
        foreach ($request->file('images') as $file) {
            $property->images()->create([
                'path' => ImageStore::store($file, 'properties/'.$property->id),
                'position' => ++$position,
            ]);
        }

        return new OwnerPropertyResource($property->load('images', 'rooms'));
    }

    public function deleteImage(Request $request, int $id, int $imageId): JsonResponse
    {
        $property = Property::visibleTo($request->user())->findOrFail($id);
        $image = $property->images()->findOrFail($imageId);

        ImageStore::delete($image->path);
        $image->delete();

        return response()->json(null, 204);
    }

    public function reorderImages(Request $request, int $id): JsonResponse
    {
        $property = Property::visibleTo($request->user())->findOrFail($id);
        $ids = $request->validate(['order' => ['required', 'array'], 'order.*' => ['integer']])['order'];

        DB::transaction(function () use ($property, $ids) {
            foreach ($ids as $position => $imageId) {
                $property->images()->whereKey($imageId)->update(['position' => $position]);
            }
        });

        return response()->json(null, 204);
    }

    /** Replaces the room list that drives the 3D tour. */
    public function syncRooms(Request $request, int $id): OwnerPropertyResource
    {
        $property = Property::visibleTo($request->user())->findOrFail($id);

        $rooms = $request->validate([
            'rooms' => ['present', 'array', 'max:12'],
            'rooms.*.name.fr' => ['required', 'string', 'max:60'],
            'rooms.*.name.en' => ['nullable', 'string', 'max:60'],
            'rooms.*.type' => ['required', Rule::in(Room::TYPES)],
            'rooms.*.width' => ['required', 'numeric', 'between:1.5,15'],
            'rooms.*.length' => ['required', 'numeric', 'between:1.5,15'],
            'rooms.*.height' => ['required', 'numeric', 'between:2.2,5'],
            'rooms.*.floor' => ['required', Rule::in(Room::FLOORS)],
            'rooms.*.wall_color' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'rooms.*.window_wall' => ['required', Rule::in(Room::WALLS)],
        ])['rooms'];

        DB::transaction(function () use ($property, $rooms) {
            $property->rooms()->delete();
            foreach (array_values($rooms) as $position => $room) {
                $property->rooms()->create([...$room, 'position' => $position]);
            }
        });

        return new OwnerPropertyResource($property->load('images', 'rooms'));
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title.fr' => ['required', 'string', 'max:120'],
            'title.en' => ['nullable', 'string', 'max:120'],
            'description.fr' => ['nullable', 'string', 'max:5000'],
            'description.en' => ['nullable', 'string', 'max:5000'],
            'type' => ['required', Rule::in(Property::TYPES)],
            'transaction' => ['required', Rule::in(Property::TRANSACTIONS)],
            'status' => ['required', Rule::in(Property::STATUSES)],
            'price' => ['required', 'integer', 'min:1000', 'max:100000000000'],
            'city' => ['required', 'string', 'max:80'],
            'district' => ['nullable', 'string', 'max:120'],
            'address' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'surface' => ['required', 'integer', 'min:5', 'max:100000'],
            'bedrooms' => ['required', 'integer', 'min:0', 'max:30'],
            'bathrooms' => ['required', 'integer', 'min:0', 'max:30'],
            'year_built' => ['nullable', 'integer', 'min:1900', 'max:'.(now()->year + 3)],
            'furnished' => ['boolean'],
            'is_featured' => ['boolean'],
            'features' => ['nullable', 'array'],
            'features.*' => [Rule::in(Property::FEATURES)],
        ]);
    }
}
