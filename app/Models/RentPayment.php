<?php

namespace App\Models;

use App\Models\Concerns\BelongsToOwner;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RentPayment extends Model
{
    use BelongsToOwner;

    public const METHODS = ['cash', 'mobile_money', 'bank_transfer', 'card'];

    protected $fillable = [
        'lease_id', 'period', 'due_date', 'amount_due', 'amount_paid',
        'paid_at', 'method', 'receipt_number',
    ];

    protected function casts(): array
    {
        return [
            'period' => 'date',
            'due_date' => 'date',
            'paid_at' => 'date',
            'amount_due' => 'integer',
            'amount_paid' => 'integer',
        ];
    }

    protected function applyOwnerConstraint(Builder $query, int $ownerId): Builder
    {
        return $query->whereHas('lease.property', fn (Builder $q) => $q->where('owner_id', $ownerId));
    }

    public function lease(): BelongsTo
    {
        return $this->belongsTo(Lease::class);
    }

    /** Derived rather than stored, so it can never drift from the amounts and dates. */
    public function status(): string
    {
        return match (true) {
            $this->amount_paid >= $this->amount_due => 'paid',
            $this->amount_paid > 0 => 'partial',
            $this->due_date->isPast() && ! $this->due_date->isToday() => 'overdue',
            default => 'pending',
        };
    }

    public function balance(): int
    {
        return max(0, $this->amount_due - $this->amount_paid);
    }

    public function scopeUnpaid(Builder $query): Builder
    {
        return $query->whereColumn('amount_paid', '<', 'amount_due');
    }

    public function scopeOverdue(Builder $query): Builder
    {
        return $query->unpaid()->whereDate('due_date', '<', now()->toDateString());
    }
}
