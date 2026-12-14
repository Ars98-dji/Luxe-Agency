<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Models\Lease;
use App\Models\MaintenanceTicket;
use App\Models\Property;
use App\Models\RentPayment;
use App\Models\VisitRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class OverviewController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $month = now()->startOfMonth();

        $rentals = Property::visibleTo($user)->where('transaction', 'rent');
        $rentalCount = (clone $rentals)->count();
        $occupied = (clone $rentals)->whereHas('leases', fn ($q) => $q->where('status', Lease::STATUS_ACTIVE))->count();

        $payments = RentPayment::visibleTo($user);
        $thisMonth = (clone $payments)->whereDate('period', $month->toDateString());

        // Twelve months of expected vs. collected rent.
        $from = $month->copy()->subMonths(11);
        $history = (clone $payments)
            ->whereDate('period', '>=', $from->toDateString())
            ->get(['period', 'amount_due', 'amount_paid'])
            ->groupBy(fn (RentPayment $p) => $p->period->format('Y-m'));

        $revenue = collect(range(0, 11))->map(function (int $i) use ($from, $history) {
            $key = $from->copy()->addMonths($i)->format('Y-m');
            $rows = $history->get($key, collect());

            return [
                'month' => $key,
                'expected' => (int) $rows->sum('amount_due'),
                'collected' => (int) $rows->sum('amount_paid'),
            ];
        });

        return response()->json([
            'kpis' => [
                'properties' => Property::visibleTo($user)->count(),
                'occupancy_rate' => $rentalCount ? round($occupied / $rentalCount * 100) : 0,
                'occupied' => $occupied,
                'rentals' => $rentalCount,
                'expected_this_month' => (int) (clone $thisMonth)->sum('amount_due'),
                'collected_this_month' => (int) (clone $thisMonth)->sum('amount_paid'),
                'overdue_amount' => (int) (clone $payments)->overdue()->get()->sum(fn ($p) => $p->balance()),
                'overdue_count' => (clone $payments)->overdue()->count(),
                'pending_visits' => VisitRequest::visibleTo($user)->where('status', 'pending')->count(),
                'open_tickets' => MaintenanceTicket::visibleTo($user)->where('status', '!=', 'resolved')->count(),
            ],
            'revenue' => $revenue,
            'upcoming_visits' => VisitRequest::visibleTo($user)
                ->with('property:id,title,reference')
                ->whereIn('status', ['pending', 'confirmed'])
                ->whereDate('preferred_date', '>=', today())
                ->orderBy('preferred_date')
                ->limit(5)
                ->get()
                ->map(fn (VisitRequest $v) => [
                    'id' => $v->id,
                    'name' => $v->name,
                    'date' => $v->preferred_date->toDateString(),
                    'time_slot' => $v->time_slot,
                    'status' => $v->status,
                    'property' => $v->property?->translate('title'),
                ]),
            'overdue' => (clone $payments)->overdue()
                ->with('lease.tenant:id,full_name,phone', 'lease.property:id,title,reference')
                ->orderBy('due_date')
                ->limit(5)
                ->get()
                ->map(fn (RentPayment $p) => [
                    'id' => $p->id,
                    'tenant' => $p->lease->tenant->full_name,
                    'phone' => $p->lease->tenant->phone,
                    'property' => $p->lease->property->translate('title'),
                    'period' => $p->period->format('Y-m'),
                    'balance' => $p->balance(),
                    'days_late' => (int) Carbon::parse($p->due_date)->diffInDays(today()),
                ]),
            'leases_ending' => Lease::visibleTo($user)
                ->with('tenant:id,full_name', 'property:id,title')
                ->where('status', Lease::STATUS_ACTIVE)
                ->whereNotNull('end_date')
                ->whereBetween('end_date', [today(), today()->addDays(90)])
                ->orderBy('end_date')
                ->get()
                ->map(fn (Lease $l) => [
                    'id' => $l->id,
                    'tenant' => $l->tenant->full_name,
                    'property' => $l->property->translate('title'),
                    'end_date' => $l->end_date->toDateString(),
                ]),
        ]);
    }
}
