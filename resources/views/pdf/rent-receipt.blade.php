@php
    $lease = $payment->lease;
    $property = $lease->property;
    $locale = app()->getLocale();
    $money = fn (int $v) => number_format($v, 0, ',', $locale === 'fr' ? ' ' : ',').' FCFA';
    $period = $payment->period->locale($locale)->translatedFormat('F Y');
@endphp
<!DOCTYPE html>
<html lang="{{ $locale }}">
<head>
<meta charset="utf-8">
<title>{{ __('app.receipt.title') }} {{ $payment->receipt_number }}</title>
<style>
    @page { margin: 48px 56px; }
    body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1c2433; line-height: 1.55; }
    .brand { font-size: 18px; font-weight: bold; letter-spacing: 0.5px; color: #0B1F3A; }
    .brand span { color: #A88B5C; }
    .muted { color: #6b7280; }
    h1 { font-size: 20px; margin: 28px 0 4px; color: #0B1F3A; }
    table { width: 100%; border-collapse: collapse; }
    .meta td { padding: 0; vertical-align: top; }
    .parties td { width: 50%; vertical-align: top; padding: 14px 16px; border: 1px solid #e5e7eb; }
    .label { text-transform: uppercase; font-size: 8.5px; letter-spacing: 1px; color: #6b7280; margin-bottom: 4px; }
    .amounts td { padding: 9px 0; border-bottom: 1px solid #eef0f3; }
    .amounts td.v { text-align: right; font-weight: bold; }
    .total td { font-size: 14px; border-bottom: 2px solid #0B1F3A; }
    .statement { margin-top: 26px; padding: 14px 16px; background: #f7f5f0; }
    .sign { margin-top: 36px; width: 45%; margin-left: 55%; border-top: 1px solid #1c2433; padding-top: 6px; text-align: center; }
    .footer { position: fixed; bottom: -20px; left: 0; right: 0; font-size: 8.5px; color: #9ca3af; text-align: center; }
</style>
</head>
<body>
<table class="meta">
    <tr>
        <td>
            <div class="brand">LUXE <span>AGENCY</span></div>
            <div class="muted">{{ $property->owner->company ?? $property->owner->name }} · {{ $property->owner->phone }}</div>
        </td>
        <td style="text-align:right">
            <div class="label">{{ __('app.receipt.number') }}</div>
            <div style="font-size:13px;font-weight:bold">{{ $payment->receipt_number }}</div>
            <div class="muted">{{ __('app.receipt.issued_on') }} {{ ($payment->paid_at ?? $payment->updated_at)->locale($locale)->isoFormat('LL') }}</div>
        </td>
    </tr>
</table>

<h1>{{ __('app.receipt.title') }}</h1>
<div class="muted" style="margin-bottom:18px">{{ __('app.receipt.period') }} : {{ ucfirst($period) }}</div>

<table class="parties">
    <tr>
        <td>
            <div class="label">{{ __('app.receipt.landlord') }}</div>
            <strong>{{ $property->owner->name }}</strong><br>
            {{ $property->owner->email }}
        </td>
        <td>
            <div class="label">{{ __('app.receipt.tenant') }}</div>
            <strong>{{ $lease->tenant->full_name }}</strong><br>
            {{ $lease->tenant->phone }}@if($lease->tenant->email) · {{ $lease->tenant->email }}@endif
        </td>
    </tr>
    <tr>
        <td colspan="2">
            <div class="label">{{ __('app.receipt.property') }}</div>
            <strong>{{ $property->reference }} · {{ $property->translate('title') }}</strong><br>
            {{ collect([$property->address, $property->district, $property->city])->filter()->join(', ') }}
        </td>
    </tr>
</table>

<table class="amounts" style="margin-top:22px">
    <tr><td>{{ __('app.receipt.rent') }}</td><td class="v">{{ $money($payment->amount_due) }}</td></tr>
    <tr><td>{{ __('app.receipt.paid_on') }}</td><td class="v">{{ $payment->paid_at?->locale($locale)->isoFormat('LL') }}</td></tr>
    <tr><td>{{ __('app.receipt.method') }}</td><td class="v">{{ __('app.receipt.methods.'.$payment->method) }}</td></tr>
    <tr class="total"><td>{{ __('app.receipt.paid') }}</td><td class="v">{{ $money($payment->amount_paid) }}</td></tr>
</table>

<div class="statement">
    {{ __('app.receipt.statement', ['tenant' => $lease->tenant->full_name, 'amount' => $money($payment->amount_paid), 'period' => $period]) }}
</div>

<div class="sign">{{ __('app.receipt.signature') }}</div>

<div class="footer">{{ __('app.receipt.footer') }}</div>
</body>
</html>
