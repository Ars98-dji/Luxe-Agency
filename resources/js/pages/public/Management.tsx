import { useTranslation } from 'react-i18next';
import { Check, FileText, KeyRound, LineChart, Wrench } from 'lucide-react';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ButtonLink } from '@/components/ui/Button';

const ICONS = [KeyRound, FileText, Wrench, LineChart];

export default function Management() {
    const { t } = useTranslation();
    useDocumentTitle(t('managementPage.eyebrow'));
    const services = t('managementPage.services', { returnObjects: true }) as { title: string; text: string }[];
    const points = t('managementPage.dashboardPoints', { returnObjects: true }) as string[];

    return (
        <div className="pb-20">
            <section className="border-b border-line">
                <div className="container-page max-w-4xl py-16 text-center lg:py-24">
                    <p className="eyebrow">{t('managementPage.eyebrow')}</p>
                    <h1 className="mt-4 text-4xl leading-tight sm:text-5xl">{t('managementPage.title')}</h1>
                    <p className="mx-auto mt-5 max-w-2xl text-[17px] leading-relaxed text-slate-600">{t('managementPage.text')}</p>
                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                        <ButtonLink to="/contact?subject=management" size="lg">{t('managementPage.cta')}</ButtonLink>
                        <ButtonLink to="/login" size="lg" variant="secondary">{t('managementPage.demoCta')}</ButtonLink>
                    </div>
                </div>
            </section>

            <section className="container-page py-20">
                <h2 className="text-3xl">{t('managementPage.servicesTitle')}</h2>
                <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2">
                    {services.map((s, i) => {
                        const Icon = ICONS[i];
                        return (
                            <div key={s.title} className="bg-white p-7">
                                <Icon className="size-6 text-brass" strokeWidth={1.5} />
                                <h3 className="mt-4 font-sans text-lg font-semibold">{s.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
                            </div>
                        );
                    })}
                </div>
            </section>

            <section className="container-page grid items-center gap-12 lg:grid-cols-2">
                <div>
                    <h2 className="text-3xl">{t('managementPage.dashboardTitle')}</h2>
                    <p className="mt-3 text-slate-600">{t('managementPage.dashboardText')}</p>
                    <ul className="mt-6 space-y-3">
                        {points.map((p) => (
                            <li key={p} className="flex items-start gap-2.5 text-slate-700"><Check className="mt-0.5 size-4 shrink-0 text-brass" /> {p}</li>
                        ))}
                    </ul>
                    <div className="mt-8 rounded-lg border border-line bg-white p-5">
                        <p className="text-sm font-semibold text-ink">{t('managementPage.feesTitle')}</p>
                        <p className="mt-1 text-sm text-slate-600">{t('managementPage.feesText')}</p>
                    </div>
                </div>
                <div className="rounded-xl border border-line bg-white p-2 shadow-xl">
                    <img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=75" alt="" loading="lazy" className="aspect-[4/3] w-full rounded-lg object-cover" />
                </div>
            </section>
        </div>
    );
}
