import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { Property } from '@/lib/types';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import TourViewer from '@/components/tour/TourViewer';
import { ButtonLink } from '@/components/ui/Button';
import LanguageSwitch from '@/components/layout/LanguageSwitch';
import { PriceTag } from '@/components/property/PropertyCard';
import { ErrorState } from '@/components/ui/Feedback';

export default function TourPage() {
    const { slug = '' } = useParams();
    const [params, setParams] = useSearchParams();
    const { t } = useTranslation();
    const locale = useLocale();

    const query = useQuery({
        queryKey: ['property', slug, locale],
        queryFn: async () => (await api.get<{ data: Property }>(`/properties/${slug}`)).data.data,
    });
    useDocumentTitle(query.data ? `${t('tour.title')} · ${query.data.title}` : null);

    const p = query.data;

    return (
        <div className="flex h-[100dvh] flex-col bg-paper">
            <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                    <Link to={`/properties/${slug}`} className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100 hover:text-ink">
                        <ArrowLeft className="size-4" /> <span className="hidden sm:inline">{t('tour.back')}</span>
                    </Link>
                    {p && (
                        <div className="min-w-0 border-l border-line pl-3">
                            <p className="truncate text-sm font-semibold text-ink">{p.title}</p>
                            <p className="truncate text-xs text-slate-500"><PriceTag property={p} /> · {p.district}, {p.city}</p>
                        </div>
                    )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <div className="hidden sm:block"><LanguageSwitch /></div>
                    {p?.status === 'available' && (
                        <ButtonLink to={`/properties/${slug}#visit`} size="sm" variant="brass">
                            <span className="hidden md:inline">{t('tour.bookVisit')}</span>
                            <span className="md:hidden">{t('visit.title')}</span>
                        </ButtonLink>
                    )}
                </div>
            </header>

            {query.isLoading ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-slate-500">
                    <Loader2 className="size-6 animate-spin" /> {t('tour.loading')}
                </div>
            ) : query.isError || !p ? (
                <div className="p-6"><ErrorState onRetry={() => query.refetch()} /></div>
            ) : (
                <>
                    <TourViewer
                        rooms={p.rooms ?? []}
                        initialRoom={Number(params.get('room') ?? 0)}
                        onRoomChange={(i) => setParams({ room: String(i) }, { replace: true })}
                        className="min-h-0 flex-1"
                    />
                    <p className="shrink-0 bg-white px-4 pb-2 text-center text-[11px] text-slate-400">{t('tour.customizeNote')}</p>
                </>
            )}
        </div>
    );
}
