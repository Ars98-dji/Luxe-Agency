<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\Lease;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tenants = Tenant::visibleTo($request->user())
            ->with(['leases' => fn ($q) => $q->where('status', Lease::STATUS_ACTIVE)->with('property:id,title,reference')])
            ->when($request->query('q'), fn ($q, $term) => $q->where(fn ($w) => $w
                ->where('full_name', 'like', "%{$term}%")
                ->orWhere('phone', 'like', "%{$term}%")
                ->orWhere('email', 'like', "%{$term}%")))
            ->orderBy('full_name')
            ->get();

        return response()->json(['data' => $tenants->map(fn (Tenant $t) => $this->present($t))]);
    }

    public function store(Request $request): JsonResponse
    {
        $tenant = Tenant::create([...$this->validated($request), 'owner_id' => $request->user()->id]);

        return response()->json(['data' => $this->present($tenant->load('leases'))], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $tenant = Tenant::visibleTo($request->user())->findOrFail($id);
        $tenant->update($this->validated($request));

        return response()->json(['data' => $this->present($tenant->load('leases'))]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $tenant = Tenant::visibleTo($request->user())->findOrFail($id);

        if ($tenant->leases()->where('status', Lease::STATUS_ACTIVE)->exists()) {
            return response()->json(['message' => __('app.tenant_has_active_lease')], 422);
        }

        $tenant->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'full_name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'email', 'max:160'],
            'phone' => ['required', 'string', 'min:8', 'max:30'],
            'profession' => ['nullable', 'string', 'max:120'],
            'id_number' => ['nullable', 'string', 'max:60'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);
    }

    private function present(Tenant $tenant): array
    {
        return [
            'id' => $tenant->id,
            'full_name' => $tenant->full_name,
            'email' => $tenant->email,
            'phone' => $tenant->phone,
            'profession' => $tenant->profession,
            'id_number' => $tenant->id_number,
            'notes' => $tenant->notes,
            'active_leases' => $tenant->leases->where('status', Lease::STATUS_ACTIVE)->values()->map(fn (Lease $l) => [
                'id' => $l->id,
                'property' => $l->property ? $l->property->reference.' · '.$l->property->translate('title') : null,
                'monthly_rent' => $l->monthly_rent,
            ]),
        ];
    }
}
