import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Mail, Phone, Video, MapPin } from 'lucide-react';
import { api } from '@/lib/api';
import type { VisitRequest } from '@/lib/types';
import { cn, date, relative } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useOwnerMutation } from '@/hooks/useOwnerMutation';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

const TONES = { pending: 'warning', confirmed: 'success', declined: 'neutral', done: 'info' } as const;
const FILTERS = ['', 'pending', 'confirmed', 'done', 'declined'] as const;

export default function Visits() {
    const { t } = useTranslation();
    const locale = useLocale();
    useDocumentTitle(t('dashboard.visits.title'));
    const [filter, setFilter] = useState<string>('');

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['owner', 'visits', filter, locale],
        queryFn: async () => (await api.get<{ data: VisitRequest[] }>('/owner/visits', { params: { status: filter || undefined } })).data.data,
    });
    const setStatus = useOwnerMutation(({ id, status }: { id: number; status: VisitRequest['status'] }) => api.patch(`/owner/visits/${id}`, { status }));

    return (
        <>
            <PageHeader title={t('dashboard.visits.title')} />
            <div className="mb-5 flex flex-wrap gap-1 rounded-md border border-line bg-white p-0.5 sm:inline-flex">
                {FILTERS.map((f) => (
                    <button key={f} onClick={() => setFilter(f)} className={cn('rounded px-3 py-1.5 text-sm', filter === f ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink')}>
                        {t(`dashboard.visits.filters.${f || 'all'}`)}
                    </button>
                ))}
            </div>

            {isError ? <ErrorState onRetry={() => refetch()} /> : isLoading ? <Skeleton className="h-64" /> : !data?.length ? (
                <EmptyState title={t('dashboard.visits.empty')} />
            ) : (
                <ul className="space-y-3">
                    {data.map((v) => (
                        <li key={v.id} className="rounded-lg border border-line bg-white p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="flex gap-4">
                                    <div className="w-14 shrink-0 rounded-md border border-line py-1.5 text-center">
                                        <p className="text-[11px] uppercase text-slate-500">{date(v.preferred_date, 'short')}</p>
                                        <p className="text-[11px] text-slate-400">{t(`visit.slots.${v.time_slot}`).split(' ')[0]}</p>
                                    </div>
                                    <div>
                                        <p className="font-medium text-ink">{v.name}</p>
                                        {v.property && <Link to={`/properties/${v.property.slug}`} target="_blank" className="text-sm text-slate-600 hover:text-ink">{v.property.reference} · {v.property.title}</Link>}
                                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                            <span className="inline-flex items-center gap-1">{v.mode === 'video' ? <Video className="size-3.5" /> : <MapPin className="size-3.5" />}{t(`visit.modes.${v.mode}`)}</span>
                                            <a href={`tel:${v.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 hover:text-ink tabular"><Phone className="size-3.5" />{v.phone}</a>
                                            <a href={`mailto:${v.email}`} className="inline-flex items-center gap-1 hover:text-ink"><Mail className="size-3.5" />{v.email}</a>
                                            <span>{t('dashboard.visits.received', { when: relative(v.created_at) })}</span>
                                        </div>
                                        {v.message && <p className="mt-2 rounded bg-paper px-3 py-2 text-sm text-slate-700">« {v.message} »</p>}
                                    </div>
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <Badge tone={TONES[v.status]}>{t(`dashboard.visits.status.${v.status}`)}</Badge>
                                    <div className="flex gap-1.5">
                                        {v.status === 'pending' && (
                                            <>
                                                <Button size="sm" variant="secondary" onClick={() => setStatus.mutate({ id: v.id, status: 'declined' })}>{t('dashboard.visits.decline')}</Button>
                                                <Button size="sm" onClick={() => setStatus.mutate({ id: v.id, status: 'confirmed' })}>{t('dashboard.visits.confirm')}</Button>
                                            </>
                                        )}
                                        {v.status === 'confirmed' && <Button size="sm" variant="secondary" onClick={() => setStatus.mutate({ id: v.id, status: 'done' })}>{t('dashboard.visits.markDone')}</Button>}
                                    </div>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
