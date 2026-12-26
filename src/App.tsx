import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AdminWorkspace } from './workspaces/admin'
import { CustomerWorkspace, CustomerLandingPage, ServiceListingPage, ServiceDetailsPage, ProviderSearchPage, ProviderProfilePage, BookingPage } from './workspaces/customer'
import ProviderWorkspace from './workspaces/provider'
import ServiceManagerWorkspace from './workspaces/service-manager'
import RegionalOperatorWorkspace from './workspaces/regional-operator'
import SupportAgentWorkspace from './workspaces/support-agent'

export function App() {
  const location = useLocation()
  if (location.pathname.startsWith('/admin')) return <AdminWorkspace />
  return <Routes>
    <Route path="/" element={<CustomerLandingPage/>} />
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
  </Routes>
}
