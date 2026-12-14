<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\VisitRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Visit requests and contact messages coming from the public site. */
class InboxController extends Controller
{
    public function visits(Request $request): JsonResponse
    {
        $visits = VisitRequest::visibleTo($request->user())
            ->with('property:id,title,reference,slug')
            ->when($request->query('status'), fn ($q, $s) => $q->where('status', $s))
            ->orderByRaw("CASE status WHEN 'pending' THEN 0 WHEN 'confirmed' THEN 1 ELSE 2 END")
            ->orderBy('preferred_date')
            ->get();

        return response()->json([
            'data' => $visits->map(fn (VisitRequest $v) => [
                'id' => $v->id,
                'name' => $v->name,
                'email' => $v->email,
                'phone' => $v->phone,
                'preferred_date' => $v->preferred_date->toDateString(),
                'time_slot' => $v->time_slot,
                'mode' => $v->mode,
                'message' => $v->message,
                'status' => $v->status,
                'created_at' => $v->created_at->toIso8601String(),
                'property' => $v->property ? [
                    'reference' => $v->property->reference,
                    'title' => $v->property->translate('title'),
                    'slug' => $v->property->slug,
                ] : null,
            ]),
        ]);
    }

    public function updateVisit(Request $request, int $id): JsonResponse
    {
        $visit = VisitRequest::visibleTo($request->user())->findOrFail($id);
        $visit->update($request->validate(['status' => ['required', Rule::in(VisitRequest::STATUSES)]]));

        return response()->json(['data' => ['id' => $visit->id, 'status' => $visit->status]]);
    }

    public function messages(Request $request): JsonResponse
    {
        $messages = ContactMessage::visibleTo($request->user())
            ->with('property:id,title,reference')
            ->latest()
            ->limit(200)
            ->get();

        return response()->json([
            'data' => $messages->map(fn (ContactMessage $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'email' => $m->email,
                'phone' => $m->phone,
                'subject' => $m->subject,
                'message' => $m->message,
                'read' => $m->read_at !== null,
                'created_at' => $m->created_at->toIso8601String(),
                'property' => $m->property ? $m->property->reference.' · '.$m->property->translate('title') : null,
            ]),
            'unread' => $messages->whereNull('read_at')->count(),
        ]);
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        ContactMessage::visibleTo($request->user())->findOrFail($id)->update(['read_at' => now()]);

        return response()->json(null, 204);
    }
}
