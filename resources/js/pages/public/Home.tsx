import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check } from 'lucide-react';
import { api } from '@/lib/api';
import type { Property } from '@/lib/types';
import { money, number } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import SearchBar from '@/components/property/SearchBar';
import PropertyCard, { PropertyCardSkeleton } from '@/components/property/PropertyCard';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/Feedback';

interface Meta {
    stats: { properties: number; cities: number; with_tour: number };
}

function DashboardPreview() {
    const { t } = useTranslation();
    const bars = [62, 70, 68, 75, 80, 78, 84, 88, 86, 92, 95, 90];
    return (
        <div className="rounded-xl border border-white/10 bg-white p-5 text-ink shadow-2xl" aria-hidden>
            <div className="grid grid-cols-3 gap-3">
                {[
                    [t('dashboard.overview.occupancy'), '92 %'],
                    [t('dashboard.overview.collected'), money(4_850_000, { compact: true })],
                    [t('dashboard.overview.overdue'), money(380_000, { compact: true })],
                ].map(([label, value]) => (
                    <div key={label} className="rounded-md border border-line p-3">
                        <p className="text-[11px] text-slate-500">{label}</p>
                        <p className="mt-1 text-lg font-semibold tabular">{value}</p>
                    </div>
                ))}
            </div>
            <div className="mt-4 rounded-md border border-line p-3">
                <p className="mb-3 text-[11px] text-slate-500">{t('dashboard.overview.revenueTitle')}</p>
                <div className="flex h-24 items-end gap-1.5">
                    {bars.map((h, i) => (
                        <div key={i} className="flex-1 rounded-sm bg-ink/85" style={{ height: `${h}%` }} />
                    ))}
                </div>
            </div>
        </div>
    );
}

export default function Home() {
    const { t } = useTranslation();
    const locale = useLocale();

    const featured = useQuery({
        queryKey: ['properties', 'featured', locale],
        queryFn: async () => (await api.get<{ data: Property[] }>('/properties/featured')).data.data,
    });
    const meta = useQuery({
        queryKey: ['properties', 'meta'],
        queryFn: async () => (await api.get<Meta>('/properties/meta')).data,
    });

    const steps = t('home.steps', { returnObjects: true }) as { title: string; text: string }[];
    const tourPoints = t('home.tourPoints', { returnObjects: true }) as string[];
    const tourTarget = featured.data?.find((p) => p.has_tour)?.slug ?? 'villa-azure-haie-vive';

    return (
        <>
            {/* Hero */}
            <section className="border-b border-line">
                <div className="container-page grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-20">
                    <div>
                        <p className="eyebrow">{t('home.eyebrow')}</p>
                        <h1 className="mt-4 text-4xl leading-[1.08] sm:text-5xl lg:text-[56px]">{t('home.title')}</h1>
                        <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-slate-600">{t('home.subtitle')}</p>
                        <SearchBar className="mt-8 max-w-xl" />
                        {meta.data && (
                            <dl className="mt-8 flex gap-8 text-sm">
                                {(
                                    [
                                        [meta.data.stats.properties, t('home.stats.properties')],
                                        [meta.data.stats.cities, t('home.stats.cities')],
                                        [meta.data.stats.with_tour, t('home.stats.tours')],
                                    ] as const
                                ).map(([value, label]) => (
                                    <div key={label}>
                                        <dt className="sr-only">{label}</dt>
                                        <dd className="font-display text-2xl text-ink tabular">{number(value)}</dd>
                                        <dd className="text-slate-500">{label}</dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                    </div>
                    <div className="relative hidden lg:block">
                        <img src="/images/hero.jpg" alt="" className="aspect-[4/5] w-full rounded-lg object-cover" fetchPriority="high" />
                        <div className="absolute -bottom-6 -left-6 max-w-[260px] rounded-lg border border-line bg-white p-4 shadow-xl">
                            <p className="text-xs text-slate-500">Villa Azure · Haie Vive</p>
                            <p className="mt-1 font-semibold text-ink tabular">{money(650_000_000)}</p>
                            <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brass">{t('property.tour3d')} <ArrowRight className="size-3" /></p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Featured */}
            <section className="container-page py-20">
                <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                    <div className="max-w-xl">
                        <h2 className="text-3xl sm:text-4xl">{t('home.featuredTitle')}</h2>
                        <p className="mt-3 text-slate-600">{t('home.featuredText')}</p>
                    </div>
                    <ButtonLink to="/properties" variant="secondary">{t('common.seeAll')} <ArrowRight className="size-4" /></ButtonLink>
                </div>
                {featured.isError ? (
                    <ErrorState onRetry={() => featured.refetch()} />
                ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {featured.isLoading
                            ? Array.from({ length: 6 }).map((_, i) => <PropertyCardSkeleton key={i} />)
                            : featured.data!.map((p) => <PropertyCard key={p.id} property={p} />)}
                    </div>
                )}
            </section>

            {/* 3D tour */}
            <section className="bg-sand/60">
                <div className="container-page grid items-center gap-12 py-20 lg:grid-cols-2">
                    <div className="overflow-hidden rounded-lg">
                        <img src="https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=75" alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                    </div>
                    <div>
                        <p className="eyebrow">{t('home.tourEyebrow')}</p>
                        <h2 className="mt-3 text-3xl sm:text-4xl">{t('home.tourTitle')}</h2>
                        <p className="mt-4 leading-relaxed text-slate-600">{t('home.tourText')}</p>
                        <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                            {tourPoints.map((point) => (
                                <li key={point} className="flex items-start gap-2 text-sm text-slate-700">
                                    <Check className="mt-0.5 size-4 shrink-0 text-brass" /> {point}
                                </li>
                            ))}
                        </ul>
                        <ButtonLink to={`/properties/${tourTarget}/tour`} className="mt-8" size="lg">{t('home.tourCta')}</ButtonLink>
                    </div>
                </div>
            </section>

            {/* Steps */}
            <section className="container-page py-20">
                <h2 className="text-3xl sm:text-4xl">{t('home.stepsTitle')}</h2>
                <ol className="mt-10 grid gap-8 md:grid-cols-3">
                    {steps.map((step, i) => (
                        <li key={step.title} className="border-t border-ink pt-5">
                            <span className="font-display text-sm text-brass tabular">0{i + 1}</span>
                            <h3 className="mt-2 font-sans text-lg font-semibold">{step.title}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
                        </li>
                    ))}
                </ol>
            </section>

            {/* Management */}
            <section className="bg-ink text-white">
                <div className="container-page grid items-center gap-12 py-20 lg:grid-cols-2">
                    <div>
                        <p className="eyebrow text-brass-light">{t('home.managementEyebrow')}</p>
                        <h2 className="mt-3 text-3xl text-white sm:text-4xl">{t('home.managementTitle')}</h2>
                        <p className="mt-4 leading-relaxed text-slate-300">{t('home.managementText')}</p>
                        <ButtonLink to="/management" variant="brass" size="lg" className="mt-8">{t('home.managementCta')}</ButtonLink>
                    </div>
                    <DashboardPreview />
                </div>
            </section>
        </>
    );
}
