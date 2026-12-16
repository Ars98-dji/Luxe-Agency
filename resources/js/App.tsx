import { lazy, Suspense, useEffect } from 'react';
import MadeByBanner from './components/MadeByBanner';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import PublicLayout from '@/components/layout/PublicLayout';
import { useUser } from '@/hooks/useAuth';
import Home from '@/pages/public/Home';

const Listings = lazy(() => import('@/pages/public/Listings'));
const PropertyPage = lazy(() => import('@/pages/public/PropertyPage'));
const TourPage = lazy(() => import('@/pages/public/TourPage'));
const Management = lazy(() => import('@/pages/public/Management'));
const About = lazy(() => import('@/pages/public/About'));
const Contact = lazy(() => import('@/pages/public/Contact'));
const Login = lazy(() => import('@/pages/public/Login'));
const ForgotPassword = lazy(() => import('@/pages/public/ForgotPassword'));
const ResetPassword = lazy(() => import('@/pages/public/ResetPassword'));
const NotFound = lazy(() => import('@/pages/public/NotFound'));

const DashboardLayout = lazy(() => import('@/components/layout/DashboardLayout'));
const Overview = lazy(() => import('@/pages/dashboard/Overview'));
const PropertiesList = lazy(() => import('@/pages/dashboard/PropertiesList'));
const PropertyEditor = lazy(() => import('@/pages/dashboard/PropertyEditor'));
const Tenants = lazy(() => import('@/pages/dashboard/Tenants'));
const Leases = lazy(() => import('@/pages/dashboard/Leases'));
const Payments = lazy(() => import('@/pages/dashboard/Payments'));
const Visits = lazy(() => import('@/pages/dashboard/Visits'));
const Messages = lazy(() => import('@/pages/dashboard/Messages'));
const Maintenance = lazy(() => import('@/pages/dashboard/Maintenance'));

export function PageLoader() {
    return (
        <div className="flex min-h-[50vh] items-center justify-center">
            <Loader2 className="size-6 animate-spin text-slate-400" aria-label="Loading" />
        </div>
    );
}

function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
    return null;
}

function RequireAuth() {
    const { data: user, isLoading } = useUser();
    const location = useLocation();
    if (isLoading) return <PageLoader />;
    if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    return <Outlet />;
}

export default function App() {
    return (
        <>
            <ScrollToTop />
            <Suspense fallback={<PageLoader />}>
                <Routes>
                    <Route element={<PublicLayout />}>
                        <Route index element={<Home />} />
                        <Route path="properties" element={<Listings />} />
                        <Route path="rent" element={<Listings transaction="rent" />} />
                        <Route path="buy" element={<Listings transaction="sale" />} />
                        <Route path="properties/:slug" element={<PropertyPage />} />
                        <Route path="management" element={<Management />} />
                        <Route path="about" element={<About />} />
                        <Route path="contact" element={<Contact />} />
                        <Route path="login" element={<Login />} />
                        <Route path="forgot-password" element={<ForgotPassword />} />
                        <Route path="reset-password" element={<ResetPassword />} />
                        <Route path="*" element={<NotFound />} />
                    </Route>

                    {/* Full-screen experience, no site chrome */}
                    <Route path="properties/:slug/tour" element={<TourPage />} />

                    <Route element={<RequireAuth />}>
                        <Route path="dashboard" element={<DashboardLayout />}>
                            <Route index element={<Overview />} />
                            <Route path="properties" element={<PropertiesList />} />
                            <Route path="properties/new" element={<PropertyEditor />} />
                            <Route path="properties/:id" element={<PropertyEditor />} />
                            <Route path="tenants" element={<Tenants />} />
                            <Route path="leases" element={<Leases />} />
                            <Route path="payments" element={<Payments />} />
                            <Route path="visits" element={<Visits />} />
                            <Route path="messages" element={<Messages />} />
                            <Route path="maintenance" element={<Maintenance />} />
                        </Route>
                    </Route>
                </Routes>
            </Suspense>
            <MadeByBanner siteName="Luxe Agency" hideOn={/\/tour$/} />
        </>
    );
}
