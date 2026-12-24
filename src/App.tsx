import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { App as AdminApp } from './pages/admin/AdminPage'
import CustomerApp from './pages/customer/CustomerApp'
import UnifiedLoginPage, { RoleWorkspace } from './pages/UnifiedLoginPage'

export function App() {
  const location = useLocation()
  if (location.pathname.startsWith('/admin')) return <AdminApp />
  return <Routes>
    <Route path="/login" element={<UnifiedLoginPage/>} />
    <Route path="/customer/login" element={<Navigate to="/login" replace/>} />
    <Route path="/customer/*" element={<CustomerApp />} />
    <Route path="/provider/*" element={<RoleWorkspace role="PROVIDER"/>} />
    <Route path="/service-manager/*" element={<RoleWorkspace role="SERVICE_MANAGER"/>} />
    <Route path="/regional-operator/*" element={<RoleWorkspace role="REGIONAL_OPERATOR"/>} />
    <Route path="/support/*" element={<RoleWorkspace role="SUPPORT_AGENT"/>} />
    <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes>
}
