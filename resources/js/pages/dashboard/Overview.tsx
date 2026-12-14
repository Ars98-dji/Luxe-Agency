import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, ArrowRight, Phone } from 'lucide-react';
import { api } from '@/lib/api';
import { date, money, month } from '@/lib/format';
import { useUser } from '@/hooks/useAuth';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { PageHeader } from '@/components/layout/DashboardLayout';
import RevenueChart from '@/components/ui/RevenueChart';
import { Badge, Card, ErrorState, Skeleton } from '@/components/ui/Feedback';

interface OverviewData {
    kpis: {
        properties: number; occupancy_rate: number; occupied: number; rentals: number;
        expected_this_month: number; collected_this_month: number; overdue_amount: number; overdue_count: number;
        pending_visits: number; open_tickets: number;
    };
    revenue: { month: string; expected: number; collected: number }[];
    upcoming_visits: { id: number; name: string; date: string; time_slot: string; status: string; property: string }[];
    overdue: { id: number; tenant: string; phone: string; property: string; period: string; balance: number; days_late: number }[];
    leases_ending: { id: number; tenant: string; property: string; end_date: string }[];
}

function Kpi({ label, value, detail, to, tone }: { label: string; value: string; detail: string; to: string; tone?: 'danger' }) {
    return (
        <Link to={to} className="group rounded-lg border border-line bg-white p-5 transition-colors hover:border-slate-300">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className={`mt-2 text-2xl font-semibold tabular ${tone === 'danger' ? 'text-danger' : 'text-ink'}`}>{value}</p>
            <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </Link>
    );
}

function Panel({ title, to, children }: { title: string; to: string; children: React.ReactNode }) {
    const { t } = useTranslation();
    return (
        <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <h2 className="font-sans text-sm font-semibold">{title}</h2>
                <Link to={to} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-ink">{t('common.seeAll')} <ArrowRight className="size-3" /></Link>
            </div>
            <div className="divide-y divide-line">{children}</div>
        </Card>
    );
}

export default function Overview() {
    const { t } = useTranslation();
    const locale = useLocale();
    const { data: user } = useUser();
    useDocumentTitle(t('dashboard.nav.overview'));

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['owner', 'overview', locale],
        queryFn: async () => (await api.get<OverviewData>('/owner/overview')).data,
    });

    const header = <PageHeader title={t('dashboard.greeting', { name: user?.name.split(' ')[0] ?? '' })} subtitle={t('dashboard.overview.subtitle')} />;

    if (isError) return <>{header}<ErrorState onRetry={() => refetch()} /></>;
    if (isLoading || !data) {
        return (
            <>
                {header}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
                <Skeleton className="mt-6 h-72" />
            </>
        );
    }

    const k = data.kpis;
    const empty = (text: string) => <p className="px-5 py-6 text-center text-sm text-slate-500">{text}</p>;

    return (
        <>
            {header}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Kpi to="/dashboard/properties" label={t('dashboard.overview.occupancy')} value={`${k.occupancy_rate} %`} detail={t('dashboard.overview.occupancyDetail', { occupied: k.occupied, total: k.rentals })} />
                <Kpi to="/dashboard/payments" label={t('dashboard.overview.collected')} value={money(k.collected_this_month)} detail={t('dashboard.overview.collectedDetail', { expected: money(k.expected_this_month) })} />
                <Kpi to="/dashboard/payments?status=overdue" tone={k.overdue_amount > 0 ? 'danger' : undefined} label={t('dashboard.overview.overdue')} value={money(k.overdue_amount)} detail={t('dashboard.overview.overdueDetail', { count: k.overdue_count })} />
                <Kpi to="/dashboard/visits" label={t('dashboard.overview.visits')} value={String(k.pending_visits)} detail={t('dashboard.overview.ticketsOpen', { count: k.open_tickets })} />
            </div>

            <Card className="mt-6 p-5">
                <h2 className="mb-2 font-sans text-sm font-semibold">{t('dashboard.overview.revenueTitle')}</h2>
                <RevenueChart data={data.revenue} />
            </Card>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Panel title={t('dashboard.overview.overdueTitle')} to="/dashboard/payments?status=overdue">
                    {data.overdue.length === 0 ? empty(t('dashboard.overview.overdueEmpty')) : data.overdue.map((o) => (
                        <div key={o.id} className="flex items-center gap-3 px-5 py-3">
                            <AlertTriangle className="size-4 shrink-0 text-danger" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-ink">{o.tenant}</p>
                                <p className="truncate text-xs text-slate-500">{o.property} · {month(o.period)} · {t('dashboard.overview.daysLate', { count: o.days_late })}</p>
                            </div>
                            <p className="text-sm font-semibold text-danger tabular">{money(o.balance)}</p>
                            <a href={`tel:${o.phone.replace(/\s/g, '')}`} className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-ink" aria-label={t('dashboard.visits.call')}><Phone className="size-4" /></a>
                        </div>
                    ))}
                </Panel>
                <Panel title={t('dashboard.overview.upcomingTitle')} to="/dashboard/visits">
                    {data.upcoming_visits.length === 0 ? empty(t('dashboard.overview.upcomingEmpty')) : data.upcoming_visits.map((v) => (
                        <div key={v.id} className="flex items-center gap-3 px-5 py-3">
                            <div className="w-12 shrink-0 text-center">
                                <p className="text-xs uppercase text-slate-500">{date(v.date, 'short')}</p>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-ink">{v.name}</p>
                                <p className="truncate text-xs text-slate-500">{v.property} · {t(`visit.slots.${v.time_slot}`)}</p>
                            </div>
                            <Badge tone={v.status === 'confirmed' ? 'success' : 'warning'}>{t(`dashboard.visits.status.${v.status}`)}</Badge>
                        </div>
                    ))}
                </Panel>
                <Panel title={t('dashboard.overview.leasesEndingTitle')} to="/dashboard/leases">
                    {data.leases_ending.length === 0 ? empty(t('dashboard.overview.leasesEndingEmpty')) : data.leases_ending.map((l) => (
                        <div key={l.id} className="flex items-center justify-between gap-3 px-5 py-3">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-ink">{l.tenant}</p>
                                <p className="truncate text-xs text-slate-500">{l.property}</p>
                            </div>
                            <p className="text-xs text-slate-600">{date(l.end_date)}</p>
                        </div>
                    ))}
                </Panel>
            </div>
        </>
    );
}
