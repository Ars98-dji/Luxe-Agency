import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Mail, Pencil, Phone, Plus, Search, Trash2 } from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import type { Tenant } from '@/lib/types';
import { money } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useOwnerMutation } from '@/hooks/useOwnerMutation';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Field';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

const EMPTY = { full_name: '', email: '', phone: '', profession: '', id_number: '', notes: '' };

export default function Tenants() {
    const { t } = useTranslation();
    const locale = useLocale();
    const toast = useToast();
    useDocumentTitle(t('dashboard.tenants.title'));
    const [q, setQ] = useState('');
    const [editing, setEditing] = useState<Tenant | 'new' | null>(null);
    const [form, setForm] = useState(EMPTY);

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['owner', 'tenants', q, locale],
        queryFn: async () => (await api.get<{ data: Tenant[] }>('/owner/tenants', { params: { q: q || undefined } })).data.data,
    });

    const save = useOwnerMutation(
        () => (editing === 'new' ? api.post('/owner/tenants', form) : api.put(`/owner/tenants/${(editing as Tenant).id}`, form)),
        t('dashboard.tenants.saved'),
        () => setEditing(null),
    );
    const remove = useOwnerMutation((id: number) => api.delete(`/owner/tenants/${id}`), t('dashboard.tenants.deleted'));

    const open = (tenant: Tenant | 'new') => {
        save.clearErrors();
        setForm(tenant === 'new' ? EMPTY : {
            full_name: tenant.full_name, email: tenant.email ?? '', phone: tenant.phone, profession: tenant.profession ?? '',
            id_number: tenant.id_number ?? '', notes: tenant.notes ?? '',
        });
        setEditing(tenant);
    };
    const field = (key: keyof typeof EMPTY) => ({ value: form[key], onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }), error: save.errors[key] });

    return (
        <>
            <PageHeader title={t('dashboard.tenants.title')} actions={<Button onClick={() => open('new')} icon={<Plus className="size-4" />}>{t('dashboard.tenants.new')}</Button>} />
            <label className="relative mb-4 block max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('dashboard.tenants.searchPlaceholder')} className="h-10 w-full rounded-md border border-line bg-white pl-9 pr-3 text-sm focus:border-ink focus:outline-none" />
            </label>

            {isError ? <ErrorState onRetry={() => refetch()} /> : isLoading ? <Skeleton className="h-64" /> : !data?.length ? (
                <EmptyState title={t('dashboard.tenants.empty')} action={<Button onClick={() => open('new')}>{t('dashboard.tenants.new')}</Button>} />
            ) : (
                <div className="overflow-x-auto rounded-lg border border-line bg-white">
                    <table className="w-full min-w-[640px] text-sm">
                        <thead className="border-b border-line bg-slate-50/70 text-left text-xs text-slate-500">
                            <tr>
                                <th className="px-4 py-2.5 font-medium">{t('dashboard.tenants.fullName')}</th>
                                <th className="px-4 py-2.5 font-medium">{t('contact.phone')}</th>
                                <th className="px-4 py-2.5 font-medium">{t('dashboard.tenants.activeLease')}</th>
                                <th className="w-24 px-4 py-2.5" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {data.map((tenant) => (
                                <tr key={tenant.id} className="hover:bg-slate-50/60">
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-ink">{tenant.full_name}</p>
                                        <p className="text-xs text-slate-500">{tenant.profession}</p>
                                    </td>
                                    <td className="px-4 py-3 text-slate-600">
                                        <a href={`tel:${tenant.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 hover:text-ink tabular"><Phone className="size-3.5" />{tenant.phone}</a>
                                        {tenant.email && <a href={`mailto:${tenant.email}`} className="mt-0.5 flex items-center gap-1.5 text-xs hover:text-ink"><Mail className="size-3.5" />{tenant.email}</a>}
                                    </td>
                                    <td className="px-4 py-3">
                                        {tenant.active_leases.length ? tenant.active_leases.map((l) => (
                                            <p key={l.id} className="text-slate-700">{l.property} <span className="text-xs text-slate-500 tabular">· {money(l.monthly_rent)}</span></p>
                                        )) : <Badge>{t('dashboard.tenants.noLease')}</Badge>}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button onClick={() => open(tenant)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-ink" aria-label={t('common.edit')}><Pencil className="size-4" /></button>
                                        <button
                                            onClick={() => window.confirm(t('common.confirmDelete')) && remove.mutate(tenant.id, { onError: (e) => toast(errorMessage(e, t('errors.generic')), 'error') })}
                                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-danger" aria-label={t('common.delete')}
                                        ><Trash2 className="size-4" /></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? t('dashboard.tenants.new') : t('dashboard.tenants.edit')}
                footer={<><Button variant="secondary" onClick={() => setEditing(null)}>{t('common.cancel')}</Button><Button onClick={() => save.mutate(undefined)} loading={save.isPending}>{t('common.save')}</Button></>}>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input wrapperClassName="sm:col-span-2" label={t('dashboard.tenants.fullName')} {...field('full_name')} />
                    <Input label={t('contact.phone')} type="tel" {...field('phone')} />
                    <Input label={t('contact.email')} type="email" {...field('email')} />
                    <Input label={t('dashboard.tenants.profession')} {...field('profession')} />
                    <Input label={t('dashboard.tenants.idNumber')} {...field('id_number')} />
                    <Textarea wrapperClassName="sm:col-span-2" rows={3} label={t('dashboard.tenants.notes')} {...field('notes')} />
                </div>
            </Modal>
        </>
    );
}
