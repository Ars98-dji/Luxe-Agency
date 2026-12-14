<?php

namespace App\Http\Controllers\Api\Owner;

use App\Http\Controllers\Controller;
use App\Http\Resources\RentPaymentResource;
use App\Models\RentPayment;
use App\Support\RentLedger;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class RentPaymentController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'month' => ['nullable', 'date_format:Y-m'],
            'status' => ['nullable', Rule::in(['paid', 'unpaid', 'overdue'])],
        ]);

        $month = isset($filters['month'])
            ? Carbon::createFromFormat('Y-m', $filters['month'])->startOfMonth()
            : now()->startOfMonth();

        // The current month is always ready without a manual "generate" step.
        if ($month->lte(now()->startOfMonth())) {
            RentLedger::generateFor($month, $request->user());
        }

        $payments = RentPayment::visibleTo($request->user())
            ->with(['lease.property', 'lease.tenant'])
            ->whereDate('period', $month->toDateString())
            ->when($filters['status'] ?? null, fn ($q, $s) => match ($s) {
                'paid' => $q->whereColumn('amount_paid', '>=', 'amount_due'),
                'unpaid' => $q->unpaid(),
                'overdue' => $q->overdue(),
            })
            ->orderBy('due_date')
            ->get();

        return RentPaymentResource::collection($payments)->additional([
            'summary' => [
                'month' => $month->format('Y-m'),
                'expected' => (int) $payments->sum('amount_due'),
                'collected' => (int) $payments->sum('amount_paid'),
                'outstanding' => (int) $payments->sum(fn (RentPayment $p) => $p->balance()),
            ],
        ]);
    }

    /** Records a full or partial payment; a receipt number is issued once the month is settled. */
    public function record(Request $request, int $id): RentPaymentResource
    {
        $payment = RentPayment::visibleTo($request->user())->findOrFail($id);

        $data = $request->validate([
            'amount' => ['required', 'integer', 'min:1', 'max:'.max($payment->balance(), 1)],
            'method' => ['required', Rule::in(RentPayment::METHODS)],
            'paid_at' => ['required', 'date', 'before_or_equal:today'],
        ]);

        $payment->amount_paid += $data['amount'];
        $payment->method = $data['method'];
        $payment->paid_at = $data['paid_at'];
        if ($payment->amount_paid >= $payment->amount_due && ! $payment->receipt_number) {
            $payment->receipt_number = RentLedger::nextReceiptNumber();
        }
        $payment->save();

        return new RentPaymentResource($payment->load('lease.property', 'lease.tenant'));
    }

    /** Rent receipt ("quittance de loyer") as a PDF, in the requested language. */
    public function receipt(Request $request, int $id): Response
    {
        $payment = RentPayment::visibleTo($request->user())
            ->with(['lease.property.owner', 'lease.tenant'])
            ->whereNotNull('receipt_number')
            ->findOrFail($id);

        $pdf = Pdf::loadView('pdf.rent-receipt', ['payment' => $payment])->setPaper('a4');

        return $pdf->stream($payment->receipt_number.'.pdf');
    }
}
