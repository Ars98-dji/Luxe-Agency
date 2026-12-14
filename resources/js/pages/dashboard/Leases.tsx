import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import type { Lease, PropertyOption, Tenant } from '@/lib/types';
import { date, money } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useOwnerMutation } from '@/hooks/useOwnerMutation';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';

const today = () => new Date().toISOString().slice(0, 10);

export default function Leases() {
    const { t } = useTranslation();
    const locale = useLocale();
    useDocumentTitle(t('dashboard.leases.title'));
    const [creating, setCreating] = useState(false);
    const [ending, setEnding] = useState<Lease | null>(null);
    const [endDate, setEndDate] = useState(today());
    const [form, setForm] = useState({ property_id: '', tenant_id: '', start_date: today(), end_date: '', monthly_rent: '', deposit: '', payment_day: '5' });

    const leases = useQuery({
        queryKey: ['owner', 'leases', locale],
        queryFn: async () => (await api.get<{ data: Lease[] }>('/owner/leases')).data.data,
    });
    const properties = useQuery({
        queryKey: ['owner', 'property-options', locale],
        queryFn: async () => (await api.get<PropertyOption[]>('/owner/properties/options')).data,
        enabled: creating,
    });
    const tenants = useQuery({
        queryKey: ['owner', 'tenants', '', locale],
        queryFn: async () => (await api.get<{ data: Tenant[] }>('/owner/tenants')).data.data,
        enabled: creating,
    });

    const create = useOwnerMutation(
        () => api.post('/owner/leases', { ...form, end_date: form.end_date || null, deposit: form.deposit || 0 }),
        t('dashboard.leases.created'),
        () => setCreating(false),
    );
    const end = useOwnerMutation(() => api.post(`/owner/leases/${ending!.id}/end`, { end_date: endDate }), t('dashboard.leases.ended_ok'), () => setEnding(null));

    const rentable = (properties.data ?? []).filter((p) => p.transaction === 'rent' && p.status !== 'rented');
    const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
        const value = e.target.value;
        setForm((f) => {
            const next = { ...f, [key]: value };
            if (key === 'property_id') {
                const p = rentable.find((x) => String(x.id) === value);
                if (p) { next.monthly_rent = String(p.price); next.deposit = String(p.price * 2); }
            }
            return next;
        });
    };

    return (
        <>
            <PageHeader title={t('dashboard.leases.title')} actions={<Button onClick={() => { create.clearErrors(); setCreating(true); }} icon={<Plus className="size-4" />}>{t('dashboard.leases.new')}</Button>} />

            {leases.isError ? <ErrorState onRetry={() => leases.refetch()} /> : leases.isLoading ? <Skeleton className="h-64" /> : !leases.data?.length ? (
                <EmptyState title={t('dashboard.leases.empty')} />
            ) : (
                <div className="overflow-x-auto rounded-lg border border-line bg-white">
                    <table className="w-full min-w-[720px] text-sm">
                        <thead className="border-b border-line bg-slate-50/70 text-left text-xs text-slate-500">
                            <tr>
                                <th className="px-4 py-2.5 font-medium">{t('dashboard.leases.property')}</th>
                                <th className="px-4 py-2.5 font-medium">{t('dashboard.leases.tenant')}</th>
                                <th className="px-4 py-2.5 text-right font-medium">{t('dashboard.leases.monthlyRent')}</th>
                                <th className="px-4 py-2.5 text-right font-medium">{t('dashboard.leases.balance')}</th>
                                <th className="px-4 py-2.5" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {leases.data.map((l) => (
                                <tr key={l.id} className={l.status === 'ended' ? 'text-slate-400' : ''}>
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-ink">{l.property?.title}</p>
                                        <p className="text-xs text-slate-500">
                                            {l.property?.reference} · {t('dashboard.leases.since', { date: date(l.start_date) })}
                                            {l.end_date && ` · ${t('dashboard.leases.until', { date: date(l.end_date) })}`}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="text-slate-700">{l.tenant?.full_name}</p>
                                        <p className="text-xs text-slate-500 tabular">{l.tenant?.phone}</p>
                                    </td>
                                    <td className="px-4 py-3 text-right tabular">{money(l.monthly_rent)}</td>
                                    <td className="px-4 py-3 text-right">
                                        {l.balance ? <span className="font-medium text-danger tabular">{money(l.balance)}</span> : <span className="text-xs text-success">{t('dashboard.leases.upToDate')}</span>}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        {l.status === 'active' ? (
                                            <Button variant="ghost" size="sm" onClick={() => { setEndDate(today()); end.clearErrors(); setEnding(l); }}>{t('dashboard.leases.end')}</Button>
                                        ) : <Badge>{t('dashboard.leases.ended')}</Badge>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal open={creating} onClose={() => setCreating(false)} title={t('dashboard.leases.new')} size="lg"
                footer={<><Button variant="secondary" onClick={() => setCreating(false)}>{t('common.cancel')}</Button><Button onClick={() => create.mutate(undefined)} loading={create.isPending}>{t('common.create')}</Button></>}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Select wrapperClassName="sm:col-span-2" label={t('dashboard.leases.property')} value={form.property_id} onChange={set('property_id')} error={create.errors.property_id}>
                        <option value="">{t('dashboard.leases.selectProperty')}</option>
                        {rentable.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </Select>
                    <Select wrapperClassName="sm:col-span-2" label={t('dashboard.leases.tenant')} value={form.tenant_id} onChange={set('tenant_id')} error={create.errors.tenant_id}
                        hint={tenants.data?.length === 0 ? t('dashboard.leases.noTenantsHint') : undefined}>
                        <option value="">{t('dashboard.leases.selectTenant')}</option>
                        {tenants.data?.map((tn) => <option key={tn.id} value={tn.id}>{tn.full_name}</option>)}
                    </Select>
                    <Input label={t('dashboard.leases.startDate')} type="date" value={form.start_date} onChange={set('start_date')} error={create.errors.start_date} />
                    <Input label={<>{t('dashboard.leases.endDate')} <span className="font-normal text-slate-400">({t('common.optional')})</span></>} type="date" value={form.end_date} onChange={set('end_date')} error={create.errors.end_date} />
                    <Input label={t('dashboard.leases.monthlyRent')} type="number" value={form.monthly_rent} onChange={set('monthly_rent')} error={create.errors.monthly_rent} />
                    <Input label={t('dashboard.leases.deposit')} type="number" value={form.deposit} onChange={set('deposit')} error={create.errors.deposit} />
                    <Input label={t('dashboard.leases.paymentDay')} type="number" min={1} max={28} value={form.payment_day} onChange={set('payment_day')} error={create.errors.payment_day} hint={t('dashboard.leases.paymentDayHint')} />
                </div>
            </Modal>

            <Modal open={ending !== null} onClose={() => setEnding(null)} title={t('dashboard.leases.endTitle')} description={t('dashboard.leases.endText')}
                footer={<><Button variant="secondary" onClick={() => setEnding(null)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => end.mutate(undefined)} loading={end.isPending}>{t('dashboard.leases.end')}</Button></>}>
                <p className="mb-4 text-sm text-slate-700">{ending?.tenant?.full_name} · {ending?.property?.title}</p>
                <Input label={t('dashboard.leases.endDate')} type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} error={end.errors.end_date} />
            </Modal>
        </>
    );
}
