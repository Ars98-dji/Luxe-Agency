import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { List, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import { api } from '@/lib/api';
import type { Paginated, Property, PropertyType, Transaction } from '@/lib/types';
import { cn } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import PropertyCard, { PropertyCardSkeleton } from '@/components/property/PropertyCard';
import type { MapPoint } from '@/components/property/PropertyMap';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Checkbox, Input, Select } from '@/components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

const PropertyMap = lazy(() => import('@/components/property/PropertyMap'));

const TYPES: PropertyType[] = ['villa', 'apartment', 'house', 'studio', 'office', 'land'];
const FEATURES = ['pool', 'garden', 'parking', 'security', 'generator', 'air_conditioning', 'water_tank', 'terrace', 'sea_view', 'elevator', 'gym', 'fitted_kitchen'];
const FILTER_KEYS = ['q', 'city', 'type', 'min_price', 'max_price', 'bedrooms', 'min_surface', 'has_tour', 'features[]'];

interface Meta {
    cities: { city: string; total: number }[];
}

function Filters({ params, set, transaction, cities }: {
    params: URLSearchParams;
    set: (key: string, value: string | string[] | null) => void;
    transaction?: Transaction;
    cities: Meta['cities'];
}) {
    const { t } = useTranslation();
    const features = params.getAll('features[]');

    return (
        <div className="space-y-5">
            <Input label={t('common.search')} defaultValue={params.get('q') ?? ''} placeholder={t('home.searchPlaceholder')}
                onKeyDown={(e) => e.key === 'Enter' && set('q', (e.target as HTMLInputElement).value || null)}
                onBlur={(e) => set('q', e.target.value || null)} />
            {!transaction && (
                <Select label={t('listings.transaction')} value={params.get('transaction') ?? ''} onChange={(e) => set('transaction', e.target.value || null)}>
                    <option value="">{t('common.all')}</option>
                    <option value="rent">{t('transactions.rent')}</option>
                    <option value="sale">{t('transactions.sale')}</option>
                </Select>
            )}
            <Select label={t('listings.city')} value={params.get('city') ?? ''} onChange={(e) => set('city', e.target.value || null)}>
                <option value="">{t('listings.anyCity')}</option>
                {cities.map((c) => <option key={c.city} value={c.city}>{c.city} ({c.total})</option>)}
            </Select>
            <Select label={t('listings.type')} value={params.get('type') ?? ''} onChange={(e) => set('type', e.target.value || null)}>
                <option value="">{t('listings.anyType')}</option>
                {TYPES.map((type) => <option key={type} value={type}>{t(`types.${type}`)}</option>)}
            </Select>
            <div className="grid grid-cols-2 gap-3">
                <Input label={t('listings.budgetMin')} type="number" inputMode="numeric" min={0} step={10000} defaultValue={params.get('min_price') ?? ''} onBlur={(e) => set('min_price', e.target.value || null)} />
                <Input label={t('listings.budgetMax')} type="number" inputMode="numeric" min={0} step={10000} defaultValue={params.get('max_price') ?? ''} onBlur={(e) => set('max_price', e.target.value || null)} />
            </div>
            <fieldset>
                <legend className="mb-1.5 text-[13px] font-medium text-slate-700">{t('listings.bedrooms')}</legend>
                <div className="grid grid-cols-5 gap-1">
                    {['', '1', '2', '3', '4'].map((value) => (
                        <button key={value} type="button" onClick={() => set('bedrooms', value || null)}
                            className={cn('h-9 rounded-md border text-sm', (params.get('bedrooms') ?? '') === value ? 'border-ink bg-ink text-white' : 'border-line bg-white text-slate-600 hover:border-slate-300')}>
                            {value ? t('listings.bedroomsMin', { count: Number(value) }) : t('listings.bedroomsAny')}
                        </button>
                    ))}
                </div>
            </fieldset>
            <Input label={t('listings.surface')} type="number" inputMode="numeric" min={0} defaultValue={params.get('min_surface') ?? ''} onBlur={(e) => set('min_surface', e.target.value || null)} />
            <Checkbox label={t('listings.withTour')} checked={params.get('has_tour') === '1'} onChange={(e) => set('has_tour', e.target.checked ? '1' : null)} />
            <fieldset>
                <legend className="mb-2 text-[13px] font-medium text-slate-700">{t('listings.features')}</legend>
                <div className="grid grid-cols-1 gap-2">
                    {FEATURES.map((f) => (
                        <Checkbox key={f} label={t(`features.${f}`)} checked={features.includes(f)}
                            onChange={(e) => set('features[]', e.target.checked ? [...features, f] : features.filter((x) => x !== f))} />
                    ))}
                </div>
            </fieldset>
        </div>
    );
}

export default function Listings({ transaction }: { transaction?: Transaction }) {
    const { t } = useTranslation();
    const locale = useLocale();
    const [params, setParams] = useSearchParams();
    const [drawer, setDrawer] = useState(false);
    const [hovered, setHovered] = useState<string | null>(null);
    const view = params.get('view') === 'map' ? 'map' : 'list';

    const title = transaction === 'rent' ? t('listings.titleRent') : transaction === 'sale' ? t('listings.titleSale') : t('listings.titleAll');
    useDocumentTitle(title);

    const query = new URLSearchParams(params);
    query.delete('view');
    if (transaction) query.set('transaction', transaction);
    const queryString = query.toString();

    const list = useQuery({
        queryKey: ['properties', 'list', queryString, locale],
        queryFn: async () => (await api.get<Paginated<Property>>(`/properties?${queryString}`)).data,
        placeholderData: keepPreviousData,
    });
    const points = useQuery({
        queryKey: ['properties', 'map', queryString, locale],
        queryFn: async () => (await api.get<{ data: MapPoint[] }>(`/properties/map?${queryString}`)).data.data,
        enabled: view === 'map',
    });
    const meta = useQuery({
        queryKey: ['properties', 'meta'],
        queryFn: async () => (await api.get<Meta>('/properties/meta')).data,
    });

    useEffect(() => {
        document.body.style.overflow = drawer ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [drawer]);

    const set = (key: string, value: string | string[] | null) => {
        const next = new URLSearchParams(params);
        next.delete(key);
        if (Array.isArray(value)) value.forEach((v) => next.append(key, v));
        else if (value) next.set(key, value);
        if (key !== 'page') next.delete('page');
        setParams(next, { replace: key !== 'page' });
    };

    const activeFilters = FILTER_KEYS.filter((k) => params.has(k)).length + (!transaction && params.has('transaction') ? 1 : 0);
    const reset = () => setParams(view === 'map' ? { view: 'map' } : {});
    const data = list.data;

    const filters = <Filters key={params.toString()} params={params} set={set} transaction={transaction} cities={meta.data?.cities ?? []} />;

    return (
        <div className="container-page py-10 pb-20">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
                <div>
                    <h1 className="text-3xl sm:text-4xl">{title}</h1>
                    <p className="mt-2 text-sm text-slate-500" aria-live="polite">
                        {data ? t('listings.results', { count: data.meta.total }) : ' '}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" className="lg:hidden" onClick={() => setDrawer(true)} icon={<SlidersHorizontal className="size-4" />}>
                        {t('listings.filters')}{activeFilters > 0 && ` (${activeFilters})`}
                    </Button>
                    <label className="flex items-center gap-2 text-sm text-slate-500">
                        <span className="hidden sm:inline">{t('listings.sort')}</span>
                        <select value={params.get('sort') ?? 'newest'} onChange={(e) => set('sort', e.target.value === 'newest' ? null : e.target.value)} className="h-10 rounded-md border border-line bg-white px-3 text-sm text-ink">
                            {(['newest', 'price_asc', 'price_desc', 'surface_desc'] as const).map((s) => <option key={s} value={s}>{t(`listings.sorts.${s}`)}</option>)}
                        </select>
                    </label>
                    <div className="flex rounded-md border border-line bg-white p-0.5">
                        {([['list', List], ['map', MapIcon]] as const).map(([v, Icon]) => (
                            <button key={v} onClick={() => set('view', v === 'map' ? 'map' : null)} aria-pressed={view === v}
                                className={cn('inline-flex h-9 items-center gap-1.5 rounded px-3 text-sm', view === v ? 'bg-ink text-white' : 'text-slate-600')}>
                                <Icon className="size-4" /> {v === 'list' ? t('listings.viewList') : t('listings.viewMap')}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-[260px_1fr]">
                <aside className="hidden lg:block">
                    <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6 pr-1">
                        <div className="mb-4 flex items-center justify-between">
                            <p className="text-sm font-semibold text-ink">{t('listings.filters')}</p>
                            {activeFilters > 0 && <button onClick={reset} className="text-xs text-slate-500 underline underline-offset-2 hover:text-ink">{t('listings.resetFilters')}</button>}
                        </div>
                        {filters}
                    </div>
                </aside>

                <div className={cn(view === 'map' && 'grid gap-6 xl:grid-cols-[1fr_1.1fr]')}>
                    {view === 'map' && (
                        <div className="h-[420px] overflow-hidden rounded-lg border border-line xl:sticky xl:top-24 xl:order-2 xl:h-[calc(100vh-8rem)]">
                            <Suspense fallback={<Skeleton className="size-full rounded-none" />}>
                                <PropertyMap points={points.data ?? []} activeSlug={hovered} className="size-full" />
                            </Suspense>
                        </div>
                    )}
                    <div>
                        {list.isError ? (
                            <ErrorState onRetry={() => list.refetch()} />
                        ) : list.isLoading ? (
                            <div className={cn('grid gap-6', view === 'map' ? 'sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3')}>
                                {Array.from({ length: 6 }).map((_, i) => <PropertyCardSkeleton key={i} />)}
                            </div>
                        ) : data!.data.length === 0 ? (
                            <EmptyState
                                title={t('listings.emptyTitle')}
                                text={t('listings.emptyText')}
                                action={
                                    <div className="flex gap-2">
                                        {activeFilters > 0 && <Button variant="secondary" onClick={reset}>{t('listings.resetFilters')}</Button>}
                                        <ButtonLink to="/contact">{t('listings.emptyCta')}</ButtonLink>
                                    </div>
                                }
                            />
                        ) : (
                            <>
                                <div className={cn('grid gap-6 transition-opacity', list.isPlaceholderData && 'opacity-60', view === 'map' ? 'sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3')}>
                                    {data!.data.map((p) => <PropertyCard key={p.id} property={p} highlighted={hovered === p.slug} onHover={setHovered} />)}
                                </div>
                                {data!.meta.last_page > 1 && (
                                    <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pagination">
                                        <Button variant="secondary" size="sm" disabled={data!.meta.current_page <= 1} onClick={() => { set('page', String(data!.meta.current_page - 1)); window.scrollTo(0, 0); }}>
                                            {t('common.previous')}
                                        </Button>
                                        <span className="text-sm text-slate-500">{t('common.page', { current: data!.meta.current_page, total: data!.meta.last_page })}</span>
                                        <Button variant="secondary" size="sm" disabled={data!.meta.current_page >= data!.meta.last_page} onClick={() => { set('page', String(data!.meta.current_page + 1)); window.scrollTo(0, 0); }}>
                                            {t('common.next')}
                                        </Button>
                                    </nav>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile filters drawer */}
            {drawer && (
                <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('listings.filters')}>
                    <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
                    <div className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col bg-paper">
                        <div className="flex items-center justify-between border-b border-line px-5 py-4">
                            <p className="font-semibold text-ink">{t('listings.filters')}</p>
                            <button onClick={() => setDrawer(false)} aria-label={t('nav.close')}><X className="size-5" /></button>
                        </div>
                        <div className="flex-1 overflow-y-auto px-5 py-5">{filters}</div>
                        <div className="flex gap-2 border-t border-line px-5 py-4">
                            <Button variant="secondary" className="flex-1" onClick={reset}>{t('listings.resetFilters')}</Button>
                            <Button className="flex-1" onClick={() => setDrawer(false)}>
                                {t('listings.showResults')}{data ? ` (${data.meta.total})` : ''}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
