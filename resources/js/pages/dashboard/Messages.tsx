import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Mail, Phone } from 'lucide-react';
import { api } from '@/lib/api';
import type { ContactMessage } from '@/lib/types';
import { cn, relative } from '@/lib/format';
import { useLocale } from '@/hooks/useLocale';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useOwnerMutation } from '@/hooks/useOwnerMutation';
import { PageHeader } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/Button';
import { Badge, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

export default function Messages() {
    const { t } = useTranslation();
    const locale = useLocale();
    useDocumentTitle(t('dashboard.messages.title'));

    const { data, isLoading, isError, refetch } = useQuery({
        queryKey: ['owner', 'messages', locale],
        queryFn: async () => (await api.get<{ data: ContactMessage[]; unread: number }>('/owner/messages')).data,
    });
    const markRead = useOwnerMutation((id: number) => api.post(`/owner/messages/${id}/read`));

    return (
        <>
            <PageHeader title={t('dashboard.messages.title')} subtitle={data ? t('dashboard.messages.unread', { count: data.unread }) : undefined} />
            {isError ? <ErrorState onRetry={() => refetch()} /> : isLoading ? <Skeleton className="h-64" /> : !data?.data.length ? (
                <EmptyState title={t('dashboard.messages.empty')} />
            ) : (
                <ul className="space-y-3">
                    {data.data.map((m) => (
                        <li key={m.id} className={cn('rounded-lg border bg-white p-5', m.read ? 'border-line' : 'border-l-4 border-line border-l-brass')}>
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <p className="font-medium text-ink">{m.name}</p>
                                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                        <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1 hover:text-ink"><Mail className="size-3.5" />{m.email}</a>
                                        {m.phone && <a href={`tel:${m.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 hover:text-ink"><Phone className="size-3.5" />{m.phone}</a>}
                                        <span>{relative(m.created_at)}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge tone="brass">{t(`contact.subjects.${m.subject}`)}</Badge>
                                </div>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">{m.property ?? t('dashboard.messages.general')}</p>
                            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">{m.message}</p>
                            <div className="mt-4 flex gap-2">
                                <a href={`mailto:${m.email}?subject=${encodeURIComponent('Luxe Agency')}`} className="inline-flex h-8 items-center rounded-md bg-ink px-3 text-sm font-medium text-white hover:bg-ink-soft">{t('dashboard.messages.reply')}</a>
                                {!m.read && <Button size="sm" variant="secondary" onClick={() => markRead.mutate(m.id)}>{t('dashboard.messages.markRead')}</Button>}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
