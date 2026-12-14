import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { MaintenanceTicket, PropertyOption } from '@/lib/types';
import { date, money } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useOwnerMutation } from '@/hooks/useOwnerMutation';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';

type Status = MaintenanceTicket['status'];
const COLUMNS: Status[] = ['open', 'in_progress', 'resolved'];
const PRIORITY_TONE = { low: 'neutral', normal: 'info', urgent: 'danger' } as const;
const EMPTY = { property_id: '', title: '', description: '', priority: 'normal', status: 'open', cost: '' };

export default function Maintenance() {
    const { t } = useTranslation();
    const locale = useLocale();
    useDocumentTitle(t('dashboard.maintenance.title'));
    const [editing, setEditing] = useState<MaintenanceTicket | 'new' | null>(null);
    const [form, setForm] = useState(EMPTY);

    const tickets = useQuery({
        queryKey: ['owner', 'maintenance', locale],
        queryFn: async () => (await api.get<{ data: MaintenanceTicket[] }>('/owner/maintenance')).data.data,
    });
    const properties = useQuery({
        queryKey: ['owner', 'property-options', locale],
        queryFn: async () => (await api.get<PropertyOption[]>('/owner/properties/options')).data,
        enabled: editing !== null,
    });

    const payload = () => ({ ...form, cost: form.cost === '' ? null : Number(form.cost), property_id: Number(form.property_id) || null });
    const save = useOwnerMutation(
        () => (editing === 'new' ? api.post('/owner/maintenance', payload()) : api.put(`/owner/maintenance/${(editing as MaintenanceTicket).id}`, payload())),
        t('dashboard.maintenance.saved'),
        () => setEditing(null),
    );
    const move = useOwnerMutation(({ id, status }: { id: number; status: Status }) => api.patch(`/owner/maintenance/${id}`, { status }));
    const remove = useOwnerMutation((id: number) => api.delete(`/owner/maintenance/${id}`));

    const open = (ticket: MaintenanceTicket | 'new') => {
        save.clearErrors();
        setForm(ticket === 'new' ? EMPTY : {
            property_id: String(ticket.property?.id ?? ''), title: ticket.title, description: ticket.description ?? '',
            priority: ticket.priority, status: ticket.status, cost: ticket.cost === null ? '' : String(ticket.cost),
        });
        setEditing(ticket);
    };
    const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

    return (
        <>
            <PageHeader title={t('dashboard.maintenance.title')} actions={<Button onClick={() => open('new')} icon={<Plus className="size-4" />}>{t('dashboard.maintenance.new')}</Button>} />

            {tickets.isError ? <ErrorState onRetry={() => tickets.refetch()} /> : tickets.isLoading ? <Skeleton className="h-64" /> : !tickets.data?.length ? (
                <EmptyState title={t('dashboard.maintenance.empty')} />
            ) : (
                <div className="grid gap-4 lg:grid-cols-3">
                    {COLUMNS.map((col) => {
                        const items = tickets.data!.filter((tk) => tk.status === col);
                        return (
                            <section key={col} className="rounded-lg bg-slate-100/70 p-3">
                                <h2 className="mb-3 flex items-center justify-between px-1 font-sans text-sm font-semibold">
                                    {t(`dashboard.maintenance.statuses.${col}`)} <span className="text-xs font-normal text-slate-500 tabular">{items.length}</span>
                                </h2>
                                <ul className="space-y-2">
                                    {items.map((tk) => (
                                        <li key={tk.id} className="rounded-md border border-line bg-white p-3">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-sm font-medium text-ink">{tk.title}</p>
                                                <Badge tone={PRIORITY_TONE[tk.priority]}>{t(`dashboard.maintenance.priorities.${tk.priority}`)}</Badge>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">{tk.property?.label}</p>
                                            {tk.description && <p className="mt-2 text-xs leading-relaxed text-slate-600">{tk.description}</p>}
                                            <div className="mt-3 flex items-center justify-between">
                                                <p className="text-xs text-slate-500 tabular">
                                                    {tk.cost !== null && money(tk.cost)}
                                                    {tk.resolved_at && ` · ${t('dashboard.maintenance.resolvedOn', { date: date(tk.resolved_at) })}`}
                                                </p>
                                                <div className="flex items-center gap-0.5">
                                                    <select value={tk.status} onChange={(e) => move.mutate({ id: tk.id, status: e.target.value as Status })} className="h-7 rounded border border-line bg-white px-1 text-xs" aria-label={t('dashboard.maintenance.status')}>
                                                        {COLUMNS.map((s) => <option key={s} value={s}>{t(`dashboard.maintenance.statuses.${s}`)}</option>)}
                                                    </select>
                                                    <button onClick={() => open(tk)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-ink" aria-label={t('common.edit')}><Pencil className="size-3.5" /></button>
                                                    <button onClick={() => window.confirm(t('common.confirmDelete')) && remove.mutate(tk.id)} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-danger" aria-label={t('common.delete')}><Trash2 className="size-3.5" /></button>
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        );
                    })}
                </div>
            )}

            <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? t('dashboard.maintenance.new') : t('dashboard.maintenance.edit')}
                footer={<><Button variant="secondary" onClick={() => setEditing(null)}>{t('common.cancel')}</Button><Button onClick={() => save.mutate(undefined)} loading={save.isPending}>{t('common.save')}</Button></>}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Select wrapperClassName="sm:col-span-2" label={t('dashboard.maintenance.property')} value={form.property_id} onChange={set('property_id')} error={save.errors.property_id}>
                        <option value="">—</option>
                        {properties.data?.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </Select>
                    <Input wrapperClassName="sm:col-span-2" label={t('dashboard.maintenance.titleLabel')} value={form.title} onChange={set('title')} error={save.errors.title} />
                    <Textarea wrapperClassName="sm:col-span-2" rows={3} label={t('dashboard.maintenance.description')} value={form.description} onChange={set('description')} />
                    <Select label={t('dashboard.maintenance.priority')} value={form.priority} onChange={set('priority')}>
                        {(['low', 'normal', 'urgent'] as const).map((p) => <option key={p} value={p}>{t(`dashboard.maintenance.priorities.${p}`)}</option>)}
                    </Select>
                    <Select label={t('dashboard.maintenance.status')} value={form.status} onChange={set('status')}>
                        {COLUMNS.map((s) => <option key={s} value={s}>{t(`dashboard.maintenance.statuses.${s}`)}</option>)}
                    </Select>
                    <Input label={t('dashboard.maintenance.cost')} type="number" min={0} value={form.cost} onChange={set('cost')} error={save.errors.cost} />
                </div>
            </Modal>
        </>
    );
}
