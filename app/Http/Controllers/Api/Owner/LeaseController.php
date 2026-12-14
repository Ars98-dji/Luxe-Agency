<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Http\Resources\LeaseResource;
use App\Models\Lease;
use App\Models\Property;
use App\Models\Tenant;
use App\Support\RentLedger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LeaseController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $leases = Lease::visibleTo($request->user())
            ->with(['property', 'tenant'])
            ->withSum(['payments as unpaid_due' => fn ($q) => $q->unpaid()], 'amount_due')
            ->withSum(['payments as unpaid_paid' => fn ($q) => $q->unpaid()], 'amount_paid')
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->orderByRaw("CASE WHEN status = 'active' THEN 0 ELSE 1 END")
            ->latest('start_date')
            ->get()
            ->each(fn (Lease $l) => $l->unpaid_total = (int) $l->unpaid_due - (int) $l->unpaid_paid);

        return LeaseResource::collection($leases);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate([
            'property_id' => ['required', 'integer'],
            'tenant_id' => ['required', 'integer'],
            'start_date' => ['required', 'date', 'after:-5 years'],
            'end_date' => ['nullable', 'date', 'after:start_date'],
            'monthly_rent' => ['required', 'integer', 'min:1000'],
            'deposit' => ['nullable', 'integer', 'min:0'],
            'payment_day' => ['required', 'integer', 'between:1,28'],
        ]);

        $property = Property::visibleTo($user)->findOrFail($data['property_id']);
        Tenant::visibleTo($user)->findOrFail($data['tenant_id']);

        if ($property->transaction !== 'rent') {
            throw ValidationException::withMessages(['property_id' => __('app.property_not_for_rent')]);
        }
        if ($property->leases()->where('status', Lease::STATUS_ACTIVE)->exists()) {
            throw ValidationException::withMessages(['property_id' => __('app.property_already_leased')]);
        }

        $lease = DB::transaction(function () use ($data, $property) {
            $lease = Lease::create([...$data, 'deposit' => $data['deposit'] ?? 0, 'status' => Lease::STATUS_ACTIVE]);
            $property->update(['status' => 'rented']);
            RentLedger::backfill($lease);

            return $lease;
        });

        return (new LeaseResource($lease->load('property', 'tenant')))->response()->setStatusCode(201);
    }

    /** Ends a lease and frees the property. Payment history is kept. */
    public function end(Request $request, int $id): LeaseResource
    {
        $lease = Lease::visibleTo($request->user())->where('status', Lease::STATUS_ACTIVE)->findOrFail($id);
        $data = $request->validate(['end_date' => ['required', 'date', 'after_or_equal:'.$lease->start_date->toDateString()]]);

        DB::transaction(function () use ($lease, $data) {
            $lease->update(['status' => Lease::STATUS_ENDED, 'end_date' => $data['end_date']]);
            $lease->property->update(['status' => 'available']);
            // Drop future months that were never paid.
            $lease->payments()->where('amount_paid', 0)->whereDate('period', '>', $data['end_date'])->delete();
        });

        return new LeaseResource($lease->load('property', 'tenant'));
    }
}
