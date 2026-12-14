import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BedDouble, Bath, Box, MapPin, Maximize } from 'lucide-react';
import type { Property } from '@/lib/types';
import { cn, money, number } from '@/lib/format';
import { Skeleton } from '@/components/ui/Feedback';

export function PriceTag({ property, className }: { property: Pick<Property, 'price' | 'transaction'>; className?: string }) {
    const { t } = useTranslation();
    return (
        <span className={cn('tabular', className)}>
            {money(property.price)}
            {property.transaction === 'rent' && <span className="ml-1 text-[0.8em] font-normal text-slate-500">{t('common.perMonth')}</span>}
        </span>
    );
}

export function PropertyFacts({ property, className }: { property: Property; className?: string }) {
    const { t } = useTranslation();
    const facts = [
        property.bedrooms > 0 && { icon: BedDouble, label: t('property.beds', { count: property.bedrooms }) },
        property.bathrooms > 0 && { icon: Bath, label: t('property.baths', { count: property.bathrooms }) },
        { icon: Maximize, label: t('property.surface', { value: number(property.surface) }) },
    ].filter(Boolean) as { icon: typeof Bath; label: string }[];

    return (
        <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-600', className)}>
            {facts.map(({ icon: Icon, label }) => (
                <li key={label} className="inline-flex items-center gap-1.5">
                    <Icon className="size-4 text-slate-400" strokeWidth={1.75} aria-hidden />
                    {label}
                </li>
            ))}
        </ul>
    );
}

export default function PropertyCard({ property, highlighted, onHover }: { property: Property; highlighted?: boolean; onHover?: (slug: string | null) => void }) {
    const { t } = useTranslation();
    const unavailable = property.status === 'rented' || property.status === 'sold';

    return (
        <article
            className={cn('group relative flex flex-col overflow-hidden rounded-lg border bg-white transition-shadow hover:shadow-[0_8px_30px_-12px_rgba(11,31,58,0.25)]', highlighted ? 'border-brass' : 'border-line')}
            onMouseEnter={() => onHover?.(property.slug)}
            onMouseLeave={() => onHover?.(null)}
        >
            <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                {property.cover && (
                    <img
                        src={property.cover.replace('w=1600', 'w=800')}
                        alt=""
                        loading="lazy"
                        className={cn('size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]', unavailable && 'grayscale-[40%]')}
                    />
                )}
                <div className="absolute left-3 top-3 flex gap-1.5">
                    <span className="rounded bg-white/95 px-2 py-0.5 text-xs font-medium text-ink">
                        {t(`transactions.${property.transaction}`)}
                    </span>
                    {unavailable && (
                        <span className="rounded bg-ink/90 px-2 py-0.5 text-xs font-medium text-white">{t(`statuses.${property.status}`)}</span>
                    )}
                </div>
                {property.has_tour && (
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded bg-ink/85 px-2 py-0.5 text-xs font-medium text-white backdrop-blur">
                        <Box className="size-3.5" aria-hidden /> {t('property.tour3d')}
                    </span>
                )}
            </div>
            <div className="flex flex-1 flex-col gap-2 p-4">
                <p className="text-[17px] font-semibold text-ink">
                    <PriceTag property={property} />
                </p>
                <h3 className="font-sans text-[15px] font-medium leading-snug text-slate-800">
                    <Link to={`/properties/${property.slug}`} className="after:absolute after:inset-0">
                        {property.title}
                    </Link>
                </h3>
                <p className="inline-flex items-center gap-1 text-[13px] text-slate-500">
                    <MapPin className="size-3.5" aria-hidden />
                    {[property.district, property.city].filter(Boolean).join(', ')}
                    <span className="text-slate-300">·</span>
                    {t(`types.${property.type}`)}
                </p>
                <PropertyFacts property={property} className="mt-auto border-t border-line pt-3" />
            </div>
        </article>
    );
}

export function PropertyCardSkeleton() {
    return (
        <div className="overflow-hidden rounded-lg border border-line bg-white">
            <Skeleton className="aspect-[4/3] rounded-none" />
            <div className="space-y-3 p-4">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="mt-4 h-4 w-full" />
            </div>
        </div>
    );
}
