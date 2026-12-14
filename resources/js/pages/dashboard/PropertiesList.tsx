import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Box, Eye, Plus, Search } from 'lucide-react';
import { api } from '@/lib/api';
import type { OwnerProperty, Paginated } from '@/lib/types';
import { cn } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { PriceTag } from '@/components/property/PropertyCard';
import { ButtonLink, Button } from '@/components/ui/Button';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

const STATUS_TONE = { draft: 'neutral', available: 'success', rented: 'info', sold: 'brass' } as const;

export default function PropertiesList() {
    const { t } = useTranslation();
    const locale = useLocale();
    useDocumentTitle(t('dashboard.properties.title'));
    const [q, setQ] = useState('');
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);

    const params = new URLSearchParams({ page: String(page), ...(q && { q }), ...(status && { status }) });
    const { data, isLoading, isError, refetch, isPlaceholderData } = useQuery({
        queryKey: ['owner', 'properties', params.toString(), locale],
        queryFn: async () => (await api.get<Paginated<OwnerProperty>>(`/owner/properties?${params}`)).data,
        placeholderData: keepPreviousData,
    });

    return (
        <>
            <PageHeader title={t('dashboard.properties.title')} actions={<ButtonLink to="/dashboard/properties/new"><Plus className="size-4" /> {t('dashboard.properties.new')}</ButtonLink>} />

            <div className="mb-4 flex flex-wrap gap-2">
                <label className="relative min-w-60 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={t('dashboard.properties.searchPlaceholder')}
                        className="h-10 w-full rounded-md border border-line bg-white pl-9 pr-3 text-sm focus:border-ink focus:outline-none" />
                </label>
                <div className="flex rounded-md border border-line bg-white p-0.5">
                    {['', 'available', 'rented', 'sold', 'draft'].map((s) => (
                        <button key={s} onClick={() => { setStatus(s); setPage(1); }} className={cn('rounded px-3 py-1.5 text-sm', status === s ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink')}>
                            {s ? t(`statuses.${s}`) : t('common.all')}
                        </button>
                    ))}
                </div>
            </div>

            {isError ? <ErrorState onRetry={() => refetch()} /> : isLoading || !data ? (
                <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
            ) : data.data.length === 0 ? (
                <EmptyState title={t('dashboard.properties.empty')} action={<ButtonLink to="/dashboard/properties/new">{t('dashboard.properties.emptyCta')}</ButtonLink>} />
            ) : (
                <>
                    <ul className={cn('divide-y divide-line overflow-hidden rounded-lg border border-line bg-white', isPlaceholderData && 'opacity-60')}>
                        {data.data.map((p) => (
                            <li key={p.id} className="relative flex items-center gap-4 px-4 py-3 hover:bg-slate-50">
                                <div className="size-14 shrink-0 overflow-hidden rounded bg-sand">
                                    {p.cover && <img src={p.cover.replace('w=1600', 'w=200')} alt="" className="size-full object-cover" loading="lazy" />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <Link to={`/dashboard/properties/${p.id}`} className="truncate text-sm font-medium text-ink after:absolute after:inset-0">{p.title}</Link>
                                        {p.rooms_count ? <Box className="size-3.5 shrink-0 text-brass" aria-label={t('property.tour3d')} /> : null}
                                    </div>
                                    <p className="truncate text-xs text-slate-500">
                                        {p.reference} · {t(`types.${p.type}`)} · {p.city}
                                        {p.active_lease && <> · {t('dashboard.properties.leasedTo', { name: p.active_lease.tenant })}</>}
                                        {p.owner && <> · {t('dashboard.properties.owner', { name: p.owner.name })}</>}
                                    </p>
                                </div>
                                <div className="hidden text-right sm:block">
                                    <p className="text-sm font-medium text-ink"><PriceTag property={p} /></p>
                                    <p className="inline-flex items-center gap-1 text-xs text-slate-500"><Eye className="size-3" /> {t('dashboard.properties.views', { count: p.views_count })}</p>
                                </div>
                                <div className="flex w-24 flex-col items-end gap-1">
                                    <Badge tone={STATUS_TONE[p.status]}>{t(`statuses.${p.status}`)}</Badge>
                                    {!p.is_published && <span className="text-[11px] text-slate-400">{t('dashboard.properties.unpublished')}</span>}
                                </div>
                            </li>
                        ))}
                    </ul>
                    {data.meta.last_page > 1 && (
                        <div className="mt-4 flex items-center justify-end gap-3 text-sm text-slate-500">
                            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('common.previous')}</Button>
                            {t('common.page', { current: data.meta.current_page, total: data.meta.last_page })}
                            <Button variant="secondary" size="sm" disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)}>{t('common.next')}</Button>
                        </div>
                    )}
                </>
            )}
        </>
    );
}
