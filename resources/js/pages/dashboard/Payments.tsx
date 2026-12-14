import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, FileDown } from 'lucide-react';
import { api } from '@/lib/api';
import type { PaymentMethod, RentPayment } from '@/lib/types';
import { cn, date, money, month } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useOwnerMutation } from '@/hooks/useOwnerMutation';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Badge, Card, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';

const METHODS: PaymentMethod[] = ['mobile_money', 'cash', 'bank_transfer', 'card'];
const TONES = { paid: 'success', partial: 'warning', overdue: 'danger', pending: 'neutral' } as const;
const today = () => new Date().toISOString().slice(0, 10);
const currentMonth = () => new Date().toISOString().slice(0, 7);

function shift(value: string, delta: number) {
    const [y, m] = value.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

interface Response { data: RentPayment[]; summary: { month: string; expected: number; collected: number; outstanding: number } }

export default function Payments() {
    const { t } = useTranslation();
    const locale = useLocale();
    useDocumentTitle(t('dashboard.payments.title'));
    const [params, setParams] = useSearchParams();
    const selectedMonth = params.get('month') ?? currentMonth();
    const status = params.get('status') ?? '';
    const [recording, setRecording] = useState<RentPayment | null>(null);
    const [form, setForm] = useState({ amount: '', method: 'mobile_money' as PaymentMethod, paid_at: today() });

    const update = (patch: Record<string, string>) => {
        const next = new URLSearchParams(params);
        Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
        setParams(next, { replace: true });
    };

    const { data, isLoading, isError, refetch, isPlaceholderData } = useQuery({
        queryKey: ['owner', 'payments', selectedMonth, status, locale],
        queryFn: async () => (await api.get<Response>('/owner/payments', { params: { month: selectedMonth, status: status || undefined } })).data,
        placeholderData: keepPreviousData,
    });

    const record = useOwnerMutation(() => api.post(`/owner/payments/${recording!.id}/record`, form), t('dashboard.payments.recorded'), () => setRecording(null));

    const openRecord = (p: RentPayment) => {
        record.clearErrors();
        setForm({ amount: String(p.balance), method: 'mobile_money', paid_at: today() });
        setRecording(p);
    };

    const s = data?.summary;
    const progress = s && s.expected ? Math.round((s.collected / s.expected) * 100) : 0;

    return (
        <>
            <PageHeader title={t('dashboard.payments.title')} subtitle={t('dashboard.payments.subtitle')} />

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 rounded-md border border-line bg-white p-0.5">
                    <button className="rounded p-2 text-slate-500 hover:bg-slate-100" onClick={() => update({ month: shift(selectedMonth, -1) })} aria-label={t('common.previous')}><ChevronLeft className="size-4" /></button>
                    <span className="min-w-36 text-center text-sm font-medium text-ink">{month(selectedMonth)}</span>
                    <button className="rounded p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={selectedMonth >= currentMonth()} onClick={() => update({ month: shift(selectedMonth, 1) })} aria-label={t('common.next')}><ChevronRight className="size-4" /></button>
                </div>
                <div className="flex rounded-md border border-line bg-white p-0.5">
                    {(['', 'unpaid', 'overdue', 'paid'] as const).map((f) => (
                        <button key={f} onClick={() => update({ status: f })} className={cn('rounded px-3 py-1.5 text-sm', status === f ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink')}>
                            {t(`dashboard.payments.filters.${f || 'all'}`)}
                        </button>
                    ))}
                </div>
            </div>

            {s && (
                <Card className="mb-5 p-5">
                    <div className="grid gap-4 sm:grid-cols-3">
                        {([['expected', s.expected], ['collected', s.collected], ['outstanding', s.outstanding]] as const).map(([k, v]) => (
                            <div key={k}>
                                <p className="text-xs text-slate-500">{t(`dashboard.payments.${k}`)}</p>
                                <p className={cn('mt-1 text-xl font-semibold tabular', k === 'outstanding' && v > 0 ? 'text-danger' : 'text-ink')}>{money(v)}</p>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                        <div className="h-full rounded-full bg-success" style={{ width: `${progress}%` }} />
                    </div>
                </Card>
            )}

            {isError ? <ErrorState onRetry={() => refetch()} /> : isLoading || !data ? <Skeleton className="h-64" /> : data.data.length === 0 ? (
                <EmptyState title={t('dashboard.payments.empty')} />
            ) : (
                <div className={cn('overflow-x-auto rounded-lg border border-line bg-white', isPlaceholderData && 'opacity-60')}>
                    <table className="w-full min-w-[760px] text-sm">
                        <thead className="border-b border-line bg-slate-50/70 text-left text-xs text-slate-500">
                            <tr>
                                <th className="px-4 py-2.5 font-medium">{t('dashboard.leases.tenant')}</th>
                                <th className="px-4 py-2.5 font-medium">{t('dashboard.payments.due')}</th>
                                <th className="px-4 py-2.5 text-right font-medium">{t('dashboard.payments.amount')}</th>
                                <th className="px-4 py-2.5 font-medium">{t('property.fields.status')}</th>
                                <th className="px-4 py-2.5" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {data.data.map((p) => (
                                <tr key={p.id}>
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-ink">{p.lease?.tenant?.full_name}</p>
                                        <p className="text-xs text-slate-500">{p.lease?.property?.reference} · {p.lease?.property?.title}</p>
                                    </td>
                                    <td className="px-4 py-3 text-slate-600">{date(p.due_date)}</td>
                                    <td className="px-4 py-3 text-right tabular">
                                        {money(p.amount_due)}
                                        {p.amount_paid > 0 && p.amount_paid < p.amount_due && <p className="text-xs text-slate-500">{t('dashboard.payments.collected')} {money(p.amount_paid)}</p>}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge tone={TONES[p.status]}>{t(`dashboard.payments.status.${p.status}`)}</Badge>
                                        {p.paid_at && p.method && <p className="mt-1 text-xs text-slate-500">{date(p.paid_at)} · {t(`dashboard.payments.methods.${p.method}`)}</p>}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {p.receipt_number ? (
                                            <a href={`/dashboard/receipts/${p.id}?lang=${locale}`} target="_blank" rel="noopener" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-xs font-medium text-ink hover:bg-slate-50">
                                                <FileDown className="size-3.5" /> {t('dashboard.payments.receipt')}
                                            </a>
                                        ) : (
                                            <Button size="sm" onClick={() => openRecord(p)}>{t('dashboard.payments.record')}</Button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal open={recording !== null} onClose={() => setRecording(null)} title={t('dashboard.payments.recordTitle')}
                description={recording ? t('dashboard.payments.recordText', { tenant: recording.lease?.tenant?.full_name, period: month(recording.period), balance: money(recording.balance) }) : undefined}
                footer={<><Button variant="secondary" onClick={() => setRecording(null)}>{t('common.cancel')}</Button><Button onClick={() => record.mutate(undefined)} loading={record.isPending}>{t('common.save')}</Button></>}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input wrapperClassName="sm:col-span-2" label={t('dashboard.payments.amountReceived')} type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} error={record.errors.amount}
                        hint={recording && <button type="button" className="underline underline-offset-2" onClick={() => setForm({ ...form, amount: String(recording.balance) })}>{t('dashboard.payments.fullAmount')} : {money(recording.balance)}</button>} />
                    <Select label={t('dashboard.payments.method')} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })} error={record.errors.method}>
                        {METHODS.map((m) => <option key={m} value={m}>{t(`dashboard.payments.methods.${m}`)}</option>)}
                    </Select>
                    <Input label={t('dashboard.payments.paidAt')} type="date" max={today()} value={form.paid_at} onChange={(e) => setForm({ ...form, paid_at: e.target.value })} error={record.errors.paid_at} />
                </div>
            </Modal>
        </>
    );
}
