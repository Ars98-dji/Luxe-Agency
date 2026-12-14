import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { money, month } from '@/lib/format';

interface Point { month: string; expected: number; collected: number }

const BAR = '#1b64be';

/**
 * Collected rent as bars; the expected amount is a dashed reference tick per month
 * (a target, not a second series). Hover shows exact values; a table is kept for screen readers.
 */
export default function RevenueChart({ data }: { data: Point[] }) {
    const { t } = useTranslation();
    const [hover, setHover] = useState<number | null>(null);
    const max = Math.max(1, ...data.map((d) => Math.max(d.expected, d.collected))) * 1.1;
    const H = 200;
    const ticks = [0, 0.5, 1].map((f) => Math.round((max / 1.1) * f));

    return (
        <div>
            <div className="mb-4 flex items-center gap-5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: BAR }} /> {t('dashboard.overview.collectedLegend')}</span>
                <span className="inline-flex items-center gap-1.5"><span className="w-4 border-t-[1.5px] border-dashed border-slate-500" /> {t('dashboard.overview.expected')}</span>
            </div>
            <div className="relative flex" style={{ height: H + 24 }}>
                <div className="flex w-14 shrink-0 flex-col-reverse justify-between pb-6 text-[11px] text-slate-400 tabular" style={{ height: H + 24 }}>
                    {ticks.map((v) => <span key={v} className="-translate-y-1/2 leading-none">{money(v, { compact: true }).replace(' FCFA', '')}</span>)}
                </div>
                <div className="relative flex-1">
                    {ticks.map((v) => (
                        <div key={v} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: 24 + (v / max) * H }} />
                    ))}
                    <div className="absolute inset-x-0 bottom-6 top-0 flex items-end">
                        {data.map((d, i) => (
                            <div
                                key={d.month}
                                className="relative flex h-full flex-1 cursor-default items-end justify-center"
                                onMouseEnter={() => setHover(i)}
                                onMouseLeave={() => setHover(null)}
                            >
                                {hover === i && <div className="absolute inset-y-0 inset-x-0.5 rounded bg-slate-100/70" />}
                                <div className="relative w-full max-w-6 rounded-t" style={{ height: `${(d.collected / max) * 100}%`, background: BAR, opacity: hover === null || hover === i ? 1 : 0.55 }} />
                                {d.expected > 0 && (
                                    <div className="absolute w-[70%] max-w-8 border-t-[1.5px] border-dashed border-slate-500" style={{ bottom: `${(d.expected / max) * 100}%` }} />
                                )}
                                <span className="absolute -bottom-5 text-[10px] text-slate-400">{month(d.month).slice(0, 3)}</span>
                            </div>
                        ))}
                    </div>
                    {hover !== null && (
                        <div
                            className="pointer-events-none absolute top-0 z-10 rounded-md border border-line bg-white px-3 py-2 text-xs shadow-lg"
                            style={{ left: `${((hover + 0.5) / data.length) * 100}%`, transform: `translateX(${hover > data.length / 2 ? '-105%' : '5%'})` }}
                        >
                            <p className="font-semibold text-ink">{month(data[hover].month)}</p>
                            <p className="mt-1 text-slate-600 tabular">{t('dashboard.overview.collectedLegend')} : {money(data[hover].collected)}</p>
                            <p className="text-slate-600 tabular">{t('dashboard.overview.expected')} : {money(data[hover].expected)}</p>
                        </div>
                    )}
                </div>
            </div>
            <table className="sr-only">
                <thead><tr><th>Month</th><th>{t('dashboard.overview.expected')}</th><th>{t('dashboard.overview.collectedLegend')}</th></tr></thead>
                <tbody>{data.map((d) => <tr key={d.month}><td>{month(d.month)}</td><td>{money(d.expected)}</td><td>{money(d.collected)}</td></tr>)}</tbody>
            </table>
        </div>
    );
}
