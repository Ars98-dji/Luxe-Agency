import { Link } from 'react-router-dom';
import { cn } from '@/lib/format';

export default function Logo({ inverted = false, to = '/' }: { inverted?: boolean; to?: string }) {
    return (
        <Link to={to} className="inline-flex items-center gap-2.5" aria-label="Luxe Agency">
            <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
                <rect width="32" height="32" rx="7" fill={inverted ? '#ffffff' : '#0B1F3A'} />
                <path d="M10 8h3v13h9v3H10z" fill="#C9AE7C" />
            </svg>
            <span className={cn('font-display text-[19px] font-medium tracking-tight', inverted ? 'text-white' : 'text-ink')}>
                Luxe Agency
            </span>
        </Link>
    );
}
