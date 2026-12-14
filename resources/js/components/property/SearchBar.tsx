import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search } from 'lucide-react';
import { cn } from '@/lib/format';
import type { Transaction } from '@/lib/types';

export default function SearchBar({ className }: { className?: string }) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [transaction, setTransaction] = useState<Transaction>('rent');
    const [q, setQ] = useState('');

    const submit = (e: FormEvent) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        navigate(`/${transaction === 'rent' ? 'rent' : 'buy'}${params.size ? `?${params}` : ''}`);
    };

    return (
        <form onSubmit={submit} className={cn('rounded-lg border border-line bg-white p-2 shadow-[0_10px_40px_-20px_rgba(11,31,58,0.35)]', className)} role="search">
            <div className="flex gap-1 px-1 pb-2" role="radiogroup">
                {(['rent', 'sale'] as const).map((value) => (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={transaction === value}
                        onClick={() => setTransaction(value)}
                        className={cn('rounded px-3 py-1.5 text-sm font-medium transition-colors', transaction === value ? 'bg-sand text-ink' : 'text-slate-500 hover:text-ink')}
                    >
                        {value === 'rent' ? t('nav.rent') : t('nav.buy')}
                    </button>
                ))}
            </div>
            <div className="flex gap-2">
                <label className="relative flex-1">
                    <span className="sr-only">{t('home.searchPlaceholder')}</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder={t('home.searchPlaceholder')}
                        className="h-12 w-full rounded-md bg-paper pl-9 pr-3 text-[15px] text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ink/10"
                    />
                </label>
                <button type="submit" className="h-12 rounded-md bg-ink px-6 text-sm font-medium text-white hover:bg-ink-soft">
                    {t('common.search')}
                </button>
            </div>
        </form>
    );
}
