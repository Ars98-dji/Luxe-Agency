<?php

namespace App\Support;

use App\Models\Lease;
use App\Models\RentPayment;
use App\Models\User;
use Illuminate\Support\Carbon;

/** Creates the monthly rent lines owed under each active lease. */
class RentLedger
{
    /** Ensures one payment line exists per active lease for the given month. Idempotent. */
    public static function generateFor(Carbon $month, ?User $user = null): int
    {
        $start = $month->copy()->startOfMonth();
        $end = $month->copy()->endOfMonth();

        $leases = ($user ? Lease::visibleTo($user) : Lease::query())
            ->where('status', Lease::STATUS_ACTIVE)
            ->whereDate('start_date', '<=', $end)
            ->where(fn ($q) => $q->whereNull('end_date')->orWhereDate('end_date', '>=', $start))
            ->get();

        $created = 0;
        foreach ($leases as $lease) {
            $created += (int) self::ensure($lease, $start);
        }

        return $created;
    }

    /** Back-fills every month from the lease start up to the current month. */
    public static function backfill(Lease $lease): void
    {
        $month = $lease->start_date->copy()->startOfMonth();
        $limit = now()->startOfMonth();

        while ($month->lte($limit)) {
            self::ensure($lease, $month);
            $month->addMonth();
        }
    }

    /**
     * Creates the line for one month if missing. Matches on the date only, because
     * drivers store dates differently (SQLite keeps a time part, MySQL does not).
     */
    private static function ensure(Lease $lease, Carbon $month): bool
    {
        $exists = RentPayment::where('lease_id', $lease->id)
            ->whereDate('period', $month->toDateString())
            ->exists();

        if ($exists) {
            return false;
        }

        RentPayment::create([
            'lease_id' => $lease->id,
            'period' => $month->toDateString(),
            'due_date' => $month->copy()->day(min($lease->payment_day, $month->daysInMonth))->toDateString(),
            'amount_due' => $lease->monthly_rent,
        ]);

        return true;
    }

    public static function nextReceiptNumber(): string
    {
        $year = now()->year;
        $count = RentPayment::where('receipt_number', 'like', "Q-{$year}-%")->count() + 1;

        do {
            $number = sprintf('Q-%d-%05d', $year, $count++);
        } while (RentPayment::where('receipt_number', $number)->exists());

        return $number;
    }
}
