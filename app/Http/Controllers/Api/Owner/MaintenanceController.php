<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\MaintenanceTicket;
use App\Models\Property;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class MaintenanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tickets = MaintenanceTicket::visibleTo($request->user())
            ->with('property:id,title,reference')
            ->orderByRaw("CASE status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END")
            ->orderByRaw("CASE priority WHEN 'urgent' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END")
            ->latest()
            ->get();

        return response()->json(['data' => $tickets->map(fn ($t) => $this->present($t))]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        Property::visibleTo($request->user())->findOrFail($data['property_id']);

        $ticket = MaintenanceTicket::create($data);

        return response()->json(['data' => $this->present($ticket->load('property'))], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $ticket = MaintenanceTicket::visibleTo($request->user())->findOrFail($id);
        $data = $this->validated($request, partial: true);

        if (isset($data['property_id'])) {
            Property::visibleTo($request->user())->findOrFail($data['property_id']);
        }
        if (($data['status'] ?? null) === 'resolved' && $ticket->status !== 'resolved') {
            $data['resolved_at'] = now();
        } elseif (isset($data['status']) && $data['status'] !== 'resolved') {
            $data['resolved_at'] = null;
        }

        $ticket->update($data);

        return response()->json(['data' => $this->present($ticket->load('property'))]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        MaintenanceTicket::visibleTo($request->user())->findOrFail($id)->delete();

        return response()->json(null, 204);
    }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'property_id' => [$required, 'integer'],
            'title' => [$required, 'string', 'max:160'],
            'description' => ['nullable', 'string', 'max:2000'],
            'priority' => [$required, Rule::in(MaintenanceTicket::PRIORITIES)],
            'status' => [$required, Rule::in(MaintenanceTicket::STATUSES)],
            'cost' => ['nullable', 'integer', 'min:0'],
        ]);
    }

    private function present(MaintenanceTicket $t): array
    {
        return [
            'id' => $t->id,
            'title' => $t->title,
            'description' => $t->description,
            'priority' => $t->priority,
            'status' => $t->status,
            'cost' => $t->cost,
            'created_at' => $t->created_at->toIso8601String(),
            'resolved_at' => $t->resolved_at?->toIso8601String(),
            'property' => $t->property ? [
                'id' => $t->property->id,
                'label' => $t->property->reference.' · '.$t->property->translate('title'),
            ] : null,
        ];
    }
}
