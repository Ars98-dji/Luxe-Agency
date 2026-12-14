import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2 } from 'lucide-react';
import { api, ensureCsrf, errorMessage, fieldErrors, type FieldErrors } from '@/lib/api';
import { date as formatDate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';

function tomorrow(): string {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
}

export default function VisitForm({ slug }: { slug: string }) {
    const { t } = useTranslation();
    const [errors, setErrors] = useState<FieldErrors>({});
    const [form, setForm] = useState({ name: '', email: '', phone: '', preferred_date: tomorrow(), time_slot: 'morning', mode: 'onsite', message: '' });
    const [sent, setSent] = useState<typeof form | null>(null);

    const mutation = useMutation({
        mutationFn: async () => {
            await ensureCsrf();
            await api.post(`/properties/${slug}/visits`, form);
        },
        onSuccess: () => {
            setSent(form);
            setErrors({});
        },
        onError: (error) => setErrors(fieldErrors(error)),
    });

    const update = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
    const submit = (e: FormEvent) => {
        e.preventDefault();
        mutation.mutate();
    };

    if (sent) {
        return (
            <div className="py-4 text-center">
                <CheckCircle2 className="mx-auto size-10 text-success" strokeWidth={1.5} />
                <p className="mt-3 font-semibold text-ink">{t('visit.successTitle')}</p>
                <p className="mt-1 text-sm text-slate-600">
                    {t('visit.successText', { name: sent.name.split(' ')[0], phone: sent.phone, date: formatDate(sent.preferred_date) })}
                </p>
                <Button variant="ghost" size="sm" className="mt-4" onClick={() => { setSent(null); mutation.reset(); }}>
                    {t('visit.another')}
                </Button>
            </div>
        );
    }

    const generalError = mutation.isError && Object.keys(errors).length === 0 ? errorMessage(mutation.error, t('errors.generic')) : null;

    return (
        <form onSubmit={submit} className="space-y-3.5" noValidate>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('visit.mode')}>
                {(['onsite', 'video'] as const).map((m) => (
                    <button key={m} type="button" role="radio" aria-checked={form.mode === m} onClick={() => setForm({ ...form, mode: m })}
                        className={`h-9 rounded-md border text-sm ${form.mode === m ? 'border-ink bg-ink text-white' : 'border-line bg-white text-slate-600'}`}>
                        {t(`visit.modes.${m}`)}
                    </button>
                ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
                <Input label={t('visit.date')} type="date" min={tomorrow()} value={form.preferred_date} onChange={update('preferred_date')} error={errors.preferred_date} required />
                <Select label={t('visit.slot')} value={form.time_slot} onChange={update('time_slot')} error={errors.time_slot}>
                    {(['morning', 'afternoon', 'evening'] as const).map((s) => <option key={s} value={s}>{t(`visit.slots.${s}`)}</option>)}
                </Select>
            </div>
            <Input label={t('visit.name')} autoComplete="name" value={form.name} onChange={update('name')} error={errors.name} required />
            <Input label={t('visit.phone')} type="tel" autoComplete="tel" value={form.phone} onChange={update('phone')} error={errors.phone} required />
            <Input label={t('visit.email')} type="email" autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} required />
            <Textarea label={<>{t('visit.message')} <span className="font-normal text-slate-400">({t('common.optional')})</span></>} rows={3} placeholder={t('visit.messagePlaceholder')} value={form.message} onChange={update('message')} error={errors.message} />
            {generalError && <p className="text-sm text-danger">{generalError}</p>}
            <Button type="submit" size="lg" className="w-full" loading={mutation.isPending}>
                {mutation.isPending ? t('visit.sending') : t('visit.submit')}
            </Button>
            <p className="text-center text-xs text-slate-500">{t('visit.privacy')}</p>
        </form>
    );
}
