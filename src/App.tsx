import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { App as AdminApp } from './pages/admin/AdminPage'
import CustomerApp from './pages/customer/CustomerApp'

export function App() {
  const location = useLocation()
  if (location.pathname.startsWith('/admin')) return <AdminApp />
  return <Routes>
    <Route path="/customer/*" element={<CustomerApp />} />
    <Route path="*" element={<Navigate to="/customer" replace />} />
  </Routes>
}
