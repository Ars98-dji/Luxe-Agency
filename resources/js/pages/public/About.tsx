import { useTranslation } from 'react-i18next';
import { Info } from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function About() {
    const { t } = useTranslation();
    useDocumentTitle(t('about.eyebrow'));
    const values = t('about.values', { returnObjects: true }) as { title: string; text: string }[];

    return (
        <div className="container-page pb-20">
            <section className="grid gap-12 py-16 lg:grid-cols-2 lg:py-24">
                <div>
                    <p className="eyebrow">{t('about.eyebrow')}</p>
                    <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">{t('about.title')}</h1>
                    <p className="mt-6 text-[17px] leading-relaxed text-slate-600">{t('about.text')}</p>
                </div>
                <img src="https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1200&q=75" alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
            </section>
            <section className="grid gap-8 border-t border-line pt-12 md:grid-cols-3">
                {values.map((v, i) => (
                    <div key={v.title}>
                        <span className="font-display text-sm text-brass tabular">0{i + 1}</span>
                        <h2 className="mt-2 font-sans text-lg font-semibold">{v.title}</h2>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">{v.text}</p>
                    </div>
                ))}
            </section>
            <p className="mt-16 flex items-start gap-2 rounded-lg border border-line bg-white p-4 text-sm text-slate-600">
                <Info className="mt-0.5 size-4 shrink-0 text-brass" /> {t('about.demoNote')}
            </p>
        </div>
    );
}
