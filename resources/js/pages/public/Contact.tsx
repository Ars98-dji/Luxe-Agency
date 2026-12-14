import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';
import { api, ensureCsrf, errorMessage, fieldErrors, type FieldErrors } from '@/lib/api';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';

const SUBJECTS = ['buy', 'rent', 'management', 'other'] as const;

export default function Contact() {
    const { t } = useTranslation();
    useDocumentTitle(t('contact.eyebrow'));
    const [params] = useSearchParams();
    const initialSubject = SUBJECTS.find((s) => s === params.get('subject')) ?? 'buy';
    const [form, setForm] = useState({ name: '', email: '', phone: '', subject: initialSubject as string, message: '' });
    const [errors, setErrors] = useState<FieldErrors>({});

    const mutation = useMutation({
        mutationFn: async () => {
            await ensureCsrf();
            await api.post('/contact', form);
        },
        onSuccess: () => {
            setErrors({});
            setForm({ name: '', email: '', phone: '', subject: initialSubject, message: '' });
        },
        onError: (error) => setErrors(fieldErrors(error)),
    });

    const update = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });
    const submit = (e: FormEvent) => {
        e.preventDefault();
        mutation.mutate();
    };

    return (
        <div className="container-page grid gap-14 py-16 pb-24 lg:grid-cols-[1fr_1.2fr] lg:py-24">
            <div>
                <p className="eyebrow">{t('contact.eyebrow')}</p>
                <h1 className="mt-4 text-4xl sm:text-5xl">{t('contact.title')}</h1>
                <p className="mt-5 text-[17px] leading-relaxed text-slate-600">{t('contact.text')}</p>
                <div className="mt-10 space-y-4 text-sm text-slate-700">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t('contact.offices')}</p>
                    <p className="flex items-center gap-3"><MapPin className="size-4 text-brass" /> Haie Vive, Cotonou · Cocody, Abidjan · Agoè, Lomé</p>
                    <p className="flex items-center gap-3"><Phone className="size-4 text-brass" /> <span className="tabular">+229 01 97 00 00 00</span></p>
                    <p className="flex items-center gap-3"><Mail className="size-4 text-brass" /> contact@luxe-agency.com</p>
                    <p className="flex items-center gap-3"><Clock className="size-4 text-brass" /> {t('contact.hours')}</p>
                </div>
            </div>

            <div className="rounded-lg border border-line bg-white p-6 sm:p-8">
                {mutation.isSuccess ? (
                    <div className="py-10 text-center">
                        <CheckCircle2 className="mx-auto size-10 text-success" strokeWidth={1.5} />
                        <p className="mt-4 text-slate-700">{t('contact.success')}</p>
                        <Button variant="ghost" className="mt-4" onClick={() => mutation.reset()}>{t('common.back')}</Button>
                    </div>
                ) : (
                    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" noValidate>
                        <Input label={t('contact.name')} autoComplete="name" value={form.name} onChange={update('name')} error={errors.name} />
                        <Input label={t('contact.email')} type="email" autoComplete="email" value={form.email} onChange={update('email')} error={errors.email} />
                        <Input label={<>{t('contact.phone')} <span className="font-normal text-slate-400">({t('common.optional')})</span></>} type="tel" autoComplete="tel" value={form.phone} onChange={update('phone')} error={errors.phone} />
                        <Select label={t('contact.subject')} value={form.subject} onChange={update('subject')} error={errors.subject}>
                            {SUBJECTS.map((s) => <option key={s} value={s}>{t(`contact.subjects.${s}`)}</option>)}
                        </Select>
                        <Textarea wrapperClassName="sm:col-span-2" label={t('contact.message')} rows={6} value={form.message} onChange={update('message')} error={errors.message} />
                        {mutation.isError && Object.keys(errors).length === 0 && (
                            <p className="text-sm text-danger sm:col-span-2">{errorMessage(mutation.error, t('errors.generic'))}</p>
                        )}
                        <div className="sm:col-span-2">
                            <Button type="submit" size="lg" loading={mutation.isPending}>
                                {mutation.isPending ? t('contact.sending') : t('contact.submit')}
                            </Button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
