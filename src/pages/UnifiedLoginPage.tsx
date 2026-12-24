import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BadgeCheck, Shield, UserRound } from 'lucide-react'
import { api, messageForError, type Role } from '../api'

type AuthUser = { id: string; fullName: string; email: string; role: Role; emailVerified: boolean }
type AuthResponse = { accessToken: string; user: AuthUser }

export function roleDestination(role: Role): string {
  switch (role) {
    case 'ADMIN': return '/admin'
    case 'CUSTOMER': return '/customer'
    case 'PROVIDER': return '/provider'
    case 'SERVICE_MANAGER': return '/service-manager'
    case 'REGIONAL_OPERATOR': return '/regional-operator'
    case 'SUPPORT_AGENT': return '/support'
  }
}

export default function UnifiedLoginPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [checkingSession, setCheckingSession] = useState(Boolean(sessionStorage.getItem('bb_access_token')))

  useEffect(() => {
    if (!sessionStorage.getItem('bb_access_token')) return
    api.get<AuthUser>('/auth/me')
      .then(({ data }) => navigate(roleDestination(data.role), { replace: true }))
      .catch(() => sessionStorage.removeItem('bb_access_token'))
      .finally(() => setCheckingSession(false))
  }, [navigate])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = mode === 'login'
        ? await api.post<AuthResponse>('/auth/login', { email: email.trim(), password })
        : await api.post<AuthResponse>('/auth/register', { fullName: fullName.trim(), email: email.trim(), password, phone: phone.trim() || null })
      sessionStorage.setItem('bb_access_token', response.data.accessToken)
      navigate(roleDestination(response.data.user.role), { replace: true })
    } catch (failure) {
      setError(messageForError(failure))
    } finally {
      setBusy(false)
    }
  }

  return <main className="login-page unified-login-page">
    <section className="login-panel unified-login-panel">
      <a className="brand brand-login" href="/login"><span className="brand-mark">B</span><span>Basha<span>Bondhu</span></span></a>
      <div className="login-copy"><span className="eyebrow">ONE ACCOUNT, THE RIGHT WORKSPACE</span><h1>{mode === 'login' ? 'Welcome back.' : 'Create your account.'}</h1><p>Sign in with your email and password. We’ll open the workspace assigned to your account.</p></div>
      <form onSubmit={event => void submit(event)} className="login-form">
        {mode === 'register' && <>
          <label>Full name<input autoComplete="name" value={fullName} onChange={event => setFullName(event.target.value)} maxLength={160} required/></label>
          <label>Phone number <span className="login-optional">Optional</span><input autoComplete="tel" type="tel" value={phone} onChange={event => setPhone(event.target.value)} maxLength={30}/></label>
        </>}
        <label>Email address<input autoComplete="username" type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required/></label>
        <label>Password<input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type="password" value={password} onChange={event => setPassword(event.target.value)} minLength={mode === 'register' ? 12 : undefined} required/>{mode === 'register' && <small>Use at least 12 characters.</small>}</label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary button-full" disabled={busy || checkingSession}>{checkingSession ? 'Checking your session…' : busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create customer account'}<ArrowRight size={15}/></button>
      </form>
      <p className="unified-login-switch">{mode === 'login' ? 'New to BashaBondhu?' : 'Already have an account?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>{mode === 'login' ? 'Create a customer account' : 'Sign in'}</button></p>
      <div className="login-security"><Shield size={16}/>Role-based access keeps each workspace separate.</div>
    </section>
    <aside className="login-aside unified-login-aside"><div className="aside-art"><div className="art-circle circle-one"/><div className="art-circle circle-two"/><div className="art-card"><span className="art-dot"/><div><b>One secure sign-in</b><small>Workspace access follows your role</small></div><ArrowUpRight size={19}/></div><div className="art-stat"><BadgeCheck size={19}/><span><b>Access by role</b><small>Customer · Provider · Team · Admin</small></span></div></div><div className="aside-text"><span>BASHABONDHU WORKSPACE</span><h2>Everything starts with the right account.</h2><p>Use your assigned account to continue to your BashaBondhu workspace.</p></div></aside>
  </main>
}

export function RoleWorkspace({ role }: { role: Exclude<Role, 'CUSTOMER' | 'ADMIN'> }) {
  const navigate = useNavigate()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checking, setChecking] = useState(true)
  useEffect(() => {
    if (!sessionStorage.getItem('bb_access_token')) { setChecking(false); return }
    api.get<AuthUser>('/auth/me').then(({ data }) => setUser(data)).catch(() => sessionStorage.removeItem('bb_access_token')).finally(() => setChecking(false))
  }, [])
  if (checking) return <main className="screen-loading"><span className="spinner"/>Loading your workspace…</main>
  if (!user) return <Navigate to="/login" replace/>
  if (user.role !== role) return <Navigate to={roleDestination(user.role)} replace/>
  const label: Record<typeof role, string> = { PROVIDER: 'Provider', SERVICE_MANAGER: 'Service manager', REGIONAL_OPERATOR: 'Regional operator', SUPPORT_AGENT: 'Support team' }
  return <main className="role-workspace-page">
    <header className="role-workspace-header"><a className="brand" href="/login"><span className="brand-mark">B</span><span>Basha<span>Bondhu</span></span></a><button className="button button-quiet" onClick={() => { sessionStorage.removeItem('bb_access_token'); navigate('/login', { replace: true }) }}><UserRound size={15}/> Sign out</button></header>
    <section className="role-workspace-card"><span className="eyebrow">{label[role].toUpperCase()} WORKSPACE</span><h1>Welcome, {user.fullName.split(' ')[0]}.</h1><p>Your account is signed in with the <b>{label[role]}</b> role. The operational tools for this workspace are not connected yet.</p><div><Shield size={16}/>Your access is limited to this role.</div><button className="button button-quiet" onClick={() => { sessionStorage.removeItem('bb_access_token'); navigate('/login', { replace: true }) }}>Sign out</button></section>
  </main>
}
