<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\Property;
use App\Models\VisitRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Public forms: visit bookings and contact messages. */
class InboundController extends Controller
{
    public function visit(Request $request, string $slug): JsonResponse
    {
        $property = Property::published()->where('slug', $slug)->firstOrFail();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['required', 'string', 'min:8', 'max:30'],
            'preferred_date' => ['required', 'date', 'after_or_equal:tomorrow', 'before:+3 months'],
            'time_slot' => ['required', Rule::in(VisitRequest::SLOTS)],
            'mode' => ['required', Rule::in(VisitRequest::MODES)],
            'message' => ['nullable', 'string', 'max:1000'],
        ]);

        $visit = $property->visitRequests()->create($data);

        return response()->json(['id' => $visit->id], 201);
    }

    public function contact(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:30'],
            'subject' => ['required', Rule::in(ContactMessage::SUBJECTS)],
            'message' => ['required', 'string', 'min:10', 'max:2000'],
            'property' => ['nullable', 'string', Rule::exists('properties', 'slug')],
        ]);

        $message = ContactMessage::create([
            ...collect($data)->except('property')->all(),
            'property_id' => isset($data['property'])
                ? Property::where('slug', $data['property'])->value('id')
                : null,
        ]);

        return response()->json(['id' => $message->id], 201);
    }
}
