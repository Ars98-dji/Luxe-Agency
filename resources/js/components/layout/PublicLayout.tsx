import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';
import { cn } from '@/lib/format';
import { useUser } from '@/hooks/useAuth';
import Logo from './Logo';
import LanguageSwitch from './LanguageSwitch';
import { ButtonLink } from '@/components/ui/Button';

const links = [
    { to: '/buy', key: 'nav.buy' },
    { to: '/rent', key: 'nav.rent' },
    { to: '/management', key: 'nav.management' },
    { to: '/about', key: 'nav.about' },
    { to: '/contact', key: 'nav.contact' },
];

function Header() {
    const { t } = useTranslation();
    const { data: user } = useUser();
    const [open, setOpen] = useState(false);
    const { pathname } = useLocation();

    useEffect(() => { setOpen(false); }, [pathname]);
    useEffect(() => {
        document.body.style.overflow = open ? 'hidden' : '';
    }, [open]);

    const account = user
        ? { to: '/dashboard', label: t('nav.dashboard') }
        : { to: '/login', label: t('nav.login') };

    return (
        <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur">
            <div className="container-page flex h-16 items-center justify-between gap-6">
                <Logo />
                <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
                    {links.map((link) => (
                        <NavLink
                            key={link.to}
                            to={link.to}
                            className={({ isActive }) =>
                                cn('rounded-md px-3 py-2 text-sm transition-colors', isActive ? 'text-ink font-medium' : 'text-slate-600 hover:text-ink')
                            }
                        >
                            {t(link.key)}
                        </NavLink>
                    ))}
                </nav>
                <div className="hidden items-center gap-3 lg:flex">
                    <LanguageSwitch />
                    <ButtonLink to={account.to} variant="secondary" size="sm">{account.label}</ButtonLink>
                </div>
                <button className="rounded-md p-2 text-ink lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? t('nav.close') : t('nav.menu')}>
                    {open ? <X className="size-6" /> : <Menu className="size-6" />}
                </button>
            </div>
            {open && (
                <div className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-paper lg:hidden">
                    <nav className="container-page flex flex-col py-4" aria-label="Mobile">
                        {links.map((link) => (
                            <NavLink key={link.to} to={link.to} className="border-b border-line py-4 font-display text-xl text-ink">
                                {t(link.key)}
                            </NavLink>
                        ))}
                        <div className="mt-6 flex items-center justify-between">
                            <LanguageSwitch />
                            <ButtonLink to={account.to}>{account.label}</ButtonLink>
                        </div>
                    </nav>
                </div>
            )}
        </header>
    );
}

function Footer() {
    const { t } = useTranslation();
    return (
        <footer className="bg-ink text-slate-300">
            <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
                <div>
                    <Logo inverted />
                    <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">{t('footer.tagline')}</p>
                </div>
                <div>
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">{t('footer.explore')}</p>
                    <ul className="space-y-2 text-sm">
                        <li><Link className="hover:text-white" to="/buy">{t('nav.buy')}</Link></li>
                        <li><Link className="hover:text-white" to="/rent">{t('nav.rent')}</Link></li>
                        <li><Link className="hover:text-white" to="/properties?has_tour=1">{t('listings.withTour')}</Link></li>
                    </ul>
                </div>
                <div>
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">{t('footer.company')}</p>
                    <ul className="space-y-2 text-sm">
                        <li><Link className="hover:text-white" to="/management">{t('nav.management')}</Link></li>
                        <li><Link className="hover:text-white" to="/about">{t('nav.about')}</Link></li>
                        <li><Link className="hover:text-white" to="/contact">{t('nav.contact')}</Link></li>
                        <li><Link className="hover:text-white" to="/login">{t('nav.login')}</Link></li>
                    </ul>
                </div>
                <div className="text-sm">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-white">Cotonou</p>
                    <p className="text-slate-400">Haie Vive, Cotonou, Bénin</p>
                    <p className="mt-1 text-slate-400 tabular">+229 01 97 00 00 00</p>
                    <p className="mt-1 text-slate-400">contact@luxe-agency.com</p>
                </div>
            </div>
            <div className="border-t border-white/10">
                <div className="container-page flex flex-col gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                    <p>{t('footer.rights', { year: new Date().getFullYear() })}</p>
                    <p>
                        {t('footer.builtBy')}{' '}
                        <a href="https://arsene-djivoedo.vercel.app" target="_blank" rel="noopener" className="text-slate-300 hover:text-white">
                            Arsène Djivoedo
                        </a>
                    </p>
                </div>
            </div>
        </footer>
    );
}

export default function PublicLayout() {
    return (
        <div className="flex min-h-screen flex-col">
            <Header />
            <main className="flex-1">
                <Outlet />
            </main>
            <Footer />
        </div>
    );
}
