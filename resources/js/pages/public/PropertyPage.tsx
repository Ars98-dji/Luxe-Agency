import { lazy, Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AxiosError } from 'axios';
import { ArrowLeft, Box, Check, MapPin, Share2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { Property } from '@/lib/types';
import { number } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import Gallery from '@/components/property/Gallery';
import VisitForm from '@/components/property/VisitForm';
import PropertyCard, { PriceTag, PropertyFacts } from '@/components/property/PropertyCard';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState, Skeleton } from '@/components/ui/Feedback';
import { useToast } from '@/components/ui/Toast';
import NotFound from './NotFound';

const PropertyMap = lazy(() => import('@/components/property/PropertyMap'));

function RoomPlan({ property }: { property: Property }) {
    const { t } = useTranslation();
    const rooms = property.rooms ?? [];
    const max = Math.max(...rooms.map((r) => Math.max(r.width, r.length)));

    return (
        <section>
            <h2 className="font-sans text-lg font-semibold">{t('property.roomsTitle')}</h2>
            <p className="mt-1 text-sm text-slate-500">{t('property.roomsText')}</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {rooms.map((room, i) => (
                    <li key={room.id ?? i}>
                        <Link to={`/properties/${property.slug}/tour?room=${i}`} className="group flex items-center gap-4 rounded-lg border border-line bg-white p-3 transition-colors hover:border-brass">
                            <div className="flex size-16 shrink-0 items-center justify-center rounded bg-paper">
                                <div className="border-2 border-ink/70 bg-sand" style={{ width: `${(room.width / max) * 52}px`, height: `${(room.length / max) * 52}px` }} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-ink">{room.name}</p>
                                <p className="text-xs text-slate-500 tabular">
                                    {room.width} × {room.length} m · {(room.width * room.length).toFixed(1)} m²
                                </p>
                            </div>
                            <Box className="size-4 text-slate-300 transition-colors group-hover:text-brass" />
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

export default function PropertyPage() {
    const { slug = '' } = useParams();
    const { t } = useTranslation();
    const locale = useLocale();
    const toast = useToast();

    const query = useQuery({
        queryKey: ['property', slug, locale],
        queryFn: async () => (await api.get<{ data: Property }>(`/properties/${slug}`)).data.data,
        retry: (count, error) => !(error instanceof AxiosError && error.response?.status === 404) && count < 1,
    });
    const similar = useQuery({
        queryKey: ['property', slug, 'similar', locale],
        queryFn: async () => (await api.get<{ data: Property[] }>(`/properties/${slug}/similar`)).data.data,
        enabled: query.isSuccess,
    });
    useDocumentTitle(query.data?.title);

    if (query.error instanceof AxiosError && query.error.response?.status === 404) return <NotFound />;
    if (query.isError) return <div className="container-page py-16"><ErrorState onRetry={() => query.refetch()} /></div>;

    if (query.isLoading || !query.data) {
        return (
            <div className="container-page py-8">
                <Skeleton className="mb-6 h-5 w-40" />
                <Skeleton className="h-[460px] w-full" />
                <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
                    <div className="space-y-4"><Skeleton className="h-9 w-2/3" /><Skeleton className="h-5 w-1/3" /><Skeleton className="h-32 w-full" /></div>
                    <Skeleton className="h-96 w-full" />
                </div>
            </div>
        );
    }

    const p = query.data;
    const available = p.status === 'available';
    const facts: [string, string][] = [
        [t('property.fields.reference'), p.reference],
        [t('property.fields.type'), t(`types.${p.type}`)],
        [t('property.fields.surface'), `${number(p.surface)} m²`],
        ...(p.bedrooms ? [[t('property.fields.bedrooms'), String(p.bedrooms)] as [string, string]] : []),
        ...(p.bathrooms ? [[t('property.fields.bathrooms'), String(p.bathrooms)] as [string, string]] : []),
        ...(p.year_built ? [[t('property.fields.yearBuilt'), String(p.year_built)] as [string, string]] : []),
        ...(p.type !== 'land' ? [[t('property.fields.furnished'), p.furnished ? t('common.yes') : t('common.no')] as [string, string]] : []),
    ];

    const share = async () => {
        const url = window.location.href;
        if (navigator.share) {
            await navigator.share({ title: p.title, url }).catch(() => {});
        } else {
            await navigator.clipboard.writeText(url);
            toast(t('property.copied'));
        }
    };

    return (
        <div className="pb-20">
            <div className="container-page py-6">
                <div className="mb-5 flex items-center justify-between">
                    <Link to={p.transaction === 'rent' ? '/rent' : '/buy'} className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-ink">
                        <ArrowLeft className="size-4" /> {p.transaction === 'rent' ? t('listings.titleRent') : t('listings.titleSale')}
                    </Link>
                    <button onClick={share} className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-ink">
                        <Share2 className="size-4" /> {t('property.share')}
                    </button>
                </div>
                <Gallery images={p.images ?? []} title={p.title} />
            </div>

            <div className="container-page grid gap-12 lg:grid-cols-[1fr_380px]">
                <div className="min-w-0 space-y-12">
                    <header>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded bg-sand px-2 py-0.5 font-medium text-ink">{t(`transactions.${p.transaction}`)}</span>
                            <span className="text-slate-500">{t('common.reference')} {p.reference}</span>
                        </div>
                        <h1 className="mt-3 text-3xl sm:text-4xl">{p.title}</h1>
                        <p className="mt-2 inline-flex items-center gap-1.5 text-slate-600">
                            <MapPin className="size-4" /> {[p.district, p.city].filter(Boolean).join(', ')}
                        </p>
                        <PropertyFacts property={p} className="mt-4 text-sm" />
                        {!available && (
                            <p className="mt-5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{t('property.unavailable')}</p>
                        )}
                        {p.has_tour && (
                            <ButtonLink to={`/properties/${p.slug}/tour`} variant="secondary" className="mt-6">
                                <Box className="size-4 text-brass" /> {t('property.startTour')}
                            </ButtonLink>
                        )}
                    </header>

                    {p.description && (
                        <section>
                            <h2 className="font-sans text-lg font-semibold">{t('property.overview')}</h2>
                            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700">{p.description}</p>
                        </section>
                    )}

                    <section>
                        <h2 className="font-sans text-lg font-semibold">{t('property.details')}</h2>
                        <dl className="mt-4 grid grid-cols-2 border-t border-line sm:grid-cols-3">
                            {facts.map(([label, value]) => (
                                <div key={label} className="border-b border-line py-3 pr-4">
                                    <dt className="text-xs text-slate-500">{label}</dt>
                                    <dd className="mt-0.5 text-sm font-medium text-ink">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    {p.features.length > 0 && (
                        <section>
                            <h2 className="font-sans text-lg font-semibold">{t('property.amenities')}</h2>
                            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {p.features.map((f) => (
                                    <li key={f} className="flex items-center gap-2 text-sm text-slate-700">
                                        <Check className="size-4 text-brass" /> {t(`features.${f}`)}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}

                    {p.has_tour && <RoomPlan property={p} />}

                    {p.latitude !== null && p.longitude !== null && (
                        <section>
                            <h2 className="font-sans text-lg font-semibold">{t('property.location')}</h2>
                            <div className="mt-4 h-72 overflow-hidden rounded-lg border border-line">
                                <Suspense fallback={<Skeleton className="size-full rounded-none" />}>
                                    <PropertyMap single className="size-full" points={[{ slug: p.slug, title: p.title, price: p.price, transaction: p.transaction, lat: p.latitude, lng: p.longitude }]} />
                                </Suspense>
                            </div>
                            <p className="mt-2 text-xs text-slate-500">{t('property.locationNote')}</p>
                        </section>
                    )}
                </div>

                <aside className="lg:row-span-2">
                    <div id="visit" className="sticky top-24 scroll-mt-24 rounded-lg border border-line bg-white p-6">
                        <p className="text-xs text-slate-500">{p.transaction === 'rent' ? t('property.priceRent') : t('property.priceSale')}</p>
                        <p className="mt-1 text-2xl font-semibold text-ink"><PriceTag property={p} /></p>
                        <p className="mt-1 text-xs text-slate-500">{p.transaction === 'rent' ? t('property.chargesNote') : t('property.feesNote')}</p>
                        {available && (
                            <>
                                <hr className="my-5 border-line" />
                                <h2 className="font-sans text-base font-semibold">{t('visit.title')}</h2>
                                <p className="mb-4 mt-1 text-sm text-slate-500">{t('visit.text')}</p>
                                <VisitForm slug={p.slug} />
                            </>
                        )}
                    </div>
                </aside>
            </div>

            {similar.data && similar.data.length > 0 && (
                <section className="container-page mt-20">
                    <h2 className="text-2xl sm:text-3xl">{t('property.similar')}</h2>
                    <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {similar.data.map((s) => <PropertyCard key={s.id} property={s} />)}
                    </div>
                </section>
            )}
        </div>
    );
}
