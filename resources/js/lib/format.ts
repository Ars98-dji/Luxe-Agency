import i18n from '@/i18n';

const localeTag = () => (i18n.language?.startsWith('en') ? 'en-GB' : 'fr-FR');

export function money(value: number, opts: { compact?: boolean } = {}): string {
    const formatted = new Intl.NumberFormat(localeTag(), {
        notation: opts.compact ? 'compact' : 'standard',
        maximumFractionDigits: opts.compact ? 1 : 0,
    }).format(value);
    return `${formatted} FCFA`;
}

export function number(value: number): string {
    return new Intl.NumberFormat(localeTag()).format(value);
}

export function date(value: string | Date, style: 'short' | 'long' = 'long'): string {
    const d = typeof value === 'string' ? new Date(value.length === 10 ? `${value}T00:00:00` : value) : value;
    return new Intl.DateTimeFormat(localeTag(), style === 'long'
        ? { day: 'numeric', month: 'long', year: 'numeric' }
        : { day: '2-digit', month: 'short' }).format(d);
}

export function month(value: string): string {
    const [y, m] = value.split('-').map(Number);
    const label = new Intl.DateTimeFormat(localeTag(), { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
    return label.charAt(0).toUpperCase() + label.slice(1);
}

export function relative(value: string): string {
    const diff = (new Date(value).getTime() - Date.now()) / 1000;
    const rtf = new Intl.RelativeTimeFormat(localeTag(), { numeric: 'auto' });
    const units: [Intl.RelativeTimeFormatUnit, number][] = [['day', 86400], ['hour', 3600], ['minute', 60]];
    for (const [unit, secs] of units) {
        if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
    }
    return rtf.format(0, 'minute');
}

export function cn(...classes: (string | false | null | undefined)[]): string {
    return classes.filter(Boolean).join(' ');
}
