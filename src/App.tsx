import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { prefetchGet } from './api'
import AdminLoadingScreen from './pages/admin/AdminLoadingScreen'
import CustomerHomeLoading from './pages/customer/CustomerHomeLoading'
import './pages/customer/customer-home-loading.css'

const AdminWorkspace = lazy(() => import('./workspaces/admin').then(module => ({ default: module.AdminWorkspace })))
const CustomerWorkspace = lazy(() => import('./workspaces/customer').then(module => ({ default: module.CustomerWorkspace })))
const CustomerLandingPage = lazy(() => import('./pages/customer/CustomerLandingPage'))
const ServiceListingPage = lazy(() => import('./pages/customer/ServiceListingPage'))
const ServiceDetailsPage = lazy(() => import('./pages/customer/ServiceDetailsPage'))
const ProviderSearchPage = lazy(() => import('./pages/customer/ProviderSearchPage'))
const ProviderProfilePage = lazy(() => import('./pages/customer/ProviderProfilePage'))
const BookingPage = lazy(() => import('./pages/customer/BookingPage'))
const ProviderWorkspace = lazy(() => import('./workspaces/provider'))
const ServiceManagerWorkspace = lazy(() => import('./workspaces/service-manager'))
const RegionalOperatorWorkspace = lazy(() => import('./workspaces/regional-operator'))
const SupportAgentWorkspace = lazy(() => import('./workspaces/support-agent'))

function RouteLoading({ admin = false }: { admin?: boolean }) {
  return admin ? <AdminLoadingScreen/> : <main className="screen-loading"><span className="spinner"/>Loading…</main>
}

export function App() {
  const location = useLocation()
  useEffect(() => {
    if (location.pathname !== '/') return

    // Start public homepage reads while the lazy landing-page chunk downloads.
    // CustomerLandingPage uses the same cache keys, so these requests are
    // deduplicated and its first render can read the completed responses.
    prefetchGet('/categories', undefined, 5 * 60_000)
    prefetchGet('/locations', { level: 'DIVISION' }, 10 * 60_000)
    prefetchGet('/services/catalog', { size: 8, sort: 'POPULARITY' }, 60_000)
    prefetchGet('/public/homepage-meta', undefined, 2 * 60_000)
    const divisionId = localStorage.getItem('bb_division_id') || ''
    prefetchGet('/providers/featured', { limit: 6, ...(divisionId ? { locationId: divisionId } : {}) }, 60_000)
  }, [location.pathname])
  if (location.pathname.startsWith('/admin')) return <Suspense fallback={<RouteLoading admin/>}><AdminWorkspace /></Suspense>
  return <Suspense fallback={<RouteLoading/>}><Routes>
    <Route path="/" element={<Suspense fallback={<CustomerHomeLoading/>}><CustomerLandingPage/></Suspense>} />
    <Route path="/services" element={<ServiceListingPage/>} />
    <Route path="/services/:id" element={<ServiceDetailsPage/>} />
    <Route path="/providers" element={<ProviderSearchPage/>} />
    <Route path="/providers/:id" element={<ProviderProfilePage/>} />
    <Route path="/book" element={<BookingPage/>} />
    <Route path="/login" element={<Navigate to={`/?auth=${new URLSearchParams(location.search).get('mode') === 'register' ? 'register' : 'login'}`} replace/>} />
    <Route path="/customer/login" element={<Navigate to="/?auth=login" replace/>} />
    <Route path="/customer/*" element={<CustomerWorkspace />} />
    <Route path="/provider/*" element={<ProviderWorkspace />} />
    <Route path="/service-manager/*" element={<ServiceManagerWorkspace />} />
    <Route path="/regional-operator/*" element={<RegionalOperatorWorkspace />} />
    <Route path="/support/*" element={<SupportAgentWorkspace />} />
    <Route path="*" element={<Navigate to="/?auth=login" replace />} />
  </Routes></Suspense>
}
