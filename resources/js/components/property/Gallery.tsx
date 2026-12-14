import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { cn } from '@/lib/format';

export default function Gallery({ images, title }: { images: { id: number; url: string }[]; title: string }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState<number | null>(null);

    useEffect(() => {
        if (open === null) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(null);
            if (e.key === 'ArrowRight') setOpen((i) => (i! + 1) % images.length);
            if (e.key === 'ArrowLeft') setOpen((i) => (i! - 1 + images.length) % images.length);
        };
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [open, images.length]);

    if (!images.length) return <div className="aspect-[16/9] rounded-lg bg-sand" />;
    const thumbs = images.slice(1, 5);

    return (
        <>
            <div className={cn('grid gap-2 overflow-hidden rounded-lg', thumbs.length ? 'md:grid-cols-[2fr_1fr]' : '')}>
                <button onClick={() => setOpen(0)} className="relative block aspect-[4/3] md:aspect-auto md:h-[460px]">
                    <img src={images[0].url} alt={title} className="size-full object-cover" fetchPriority="high" />
                </button>
                {thumbs.length > 0 && (
                    <div className="hidden grid-cols-2 gap-2 md:grid md:h-[460px]" style={{ gridTemplateRows: thumbs.length > 2 ? '1fr 1fr' : '1fr' }}>
                        {thumbs.map((img, i) => (
                            <button key={img.id} onClick={() => setOpen(i + 1)} className={cn('relative overflow-hidden', thumbs.length === 1 && 'col-span-2', thumbs.length === 3 && i === 0 && 'col-span-2')}>
                                <img src={img.url.replace('w=1600', 'w=700')} alt="" loading="lazy" className="size-full object-cover transition-transform duration-300 hover:scale-[1.03]" />
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <button onClick={() => setOpen(0)} className="mt-3 inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-ink">
                <Images className="size-4" /> {t('property.photos', { count: images.length })}
            </button>

            {open !== null && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95" role="dialog" aria-modal="true" aria-label={title}>
                    <button onClick={() => setOpen(null)} className="absolute right-4 top-4 rounded-full p-2 text-white/80 hover:bg-white/10" aria-label={t('nav.close')}>
                        <X className="size-6" />
                    </button>
                    <button onClick={() => setOpen((open - 1 + images.length) % images.length)} className="absolute left-2 rounded-full p-3 text-white/80 hover:bg-white/10 sm:left-6" aria-label={t('common.previous')}>
                        <ChevronLeft className="size-7" />
                    </button>
                    <img src={images[open].url} alt="" className="max-h-[85vh] max-w-[90vw] object-contain" />
                    <button onClick={() => setOpen((open + 1) % images.length)} className="absolute right-2 rounded-full p-3 text-white/80 hover:bg-white/10 sm:right-6" aria-label={t('common.next')}>
                        <ChevronRight className="size-7" />
                    </button>
                    <p className="absolute bottom-5 text-sm text-white/70 tabular">{open + 1} / {images.length}</p>
                </div>
            )}
        </>
    );
}
