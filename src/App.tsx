import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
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
