import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BadgeCheck, Shield, UserRound, CalendarDays, Clock3 } from 'lucide-react'
import { api, messageForError, type Role, type BookingStatus, type AdminBooking } from '../api'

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
  if (role === 'PROVIDER') return <ProviderBookingWorkspace user={user} onSignOut={() => { sessionStorage.removeItem('bb_access_token'); navigate('/login', { replace: true }) }}/>
  const label: Record<typeof role, string> = { SERVICE_MANAGER: 'Service manager', REGIONAL_OPERATOR: 'Regional operator', SUPPORT_AGENT: 'Support team' }
  return <main className="role-workspace-page">
    <header className="role-workspace-header"><a className="brand" href="/login"><span className="brand-mark">B</span><span>Basha<span>Bondhu</span></span></a><button className="button button-quiet" onClick={() => { sessionStorage.removeItem('bb_access_token'); navigate('/login', { replace: true }) }}><UserRound size={15}/> Sign out</button></header>
    <section className="role-workspace-card"><span className="eyebrow">{label[role].toUpperCase()} WORKSPACE</span><h1>Welcome, {user.fullName.split(' ')[0]}.</h1><p>Your account is signed in with the <b>{label[role]}</b> role. The operational tools for this workspace are not connected yet.</p><div><Shield size={16}/>Your access is limited to this role.</div><button className="button button-quiet" onClick={() => { sessionStorage.removeItem('bb_access_token'); navigate('/login', { replace: true }) }}>Sign out</button></section>
  </main>
}

function ProviderBookingWorkspace({user,onSignOut}:{user:AuthUser;onSignOut:()=>void}) {
  const [requests,setRequests]=useState<AdminBooking[]>([])
  const [assigned,setAssigned]=useState<AdminBooking[]>([])
  const [busy,setBusy]=useState(true)
  const [error,setError]=useState('')
  async function load(){setBusy(true);try{const [r,a]=await Promise.all([api.get<AdminBooking[]>('/bookings/provider/requests'),api.get<AdminBooking[]>('/bookings/provider/mine')]);setRequests(r.data);setAssigned(a.data);setError('')}catch(failure){setError(messageForError(failure))}finally{setBusy(false)}}
  useEffect(()=>{void load()},[])
  async function update(id:string,status:BookingStatus,reason?:string){try{await api.patch(`/bookings/${id}/status`,{status,...(reason?{reason}:{})});await load()}catch(failure){setError(messageForError(failure))}}
  async function uploadEvidence(id:string,stage:'BEFORE_SERVICE'|'AFTER_SERVICE',file:File){if(file.size>10*1024*1024){setError('Evidence files must be 10 MB or smaller.');return}try{const{data}=await api.post<{uploadUrl:string}>(`/bookings/${id}/evidence/upload-url`,{stage,filename:file.name,contentType:file.type,sizeBytes:file.size});const result=await fetch(data.uploadUrl,{method:'PUT',headers:{'Content-Type':file.type},body:file});if(!result.ok)throw new Error('The file upload did not finish. Try again.');setError('');await load()}catch(failure){setError(messageForError(failure))}}
  function nextAction(booking:AdminBooking){const map:Partial<Record<BookingStatus,{next:BookingStatus;label:string}>>={CONFIRMED:{next:'PROVIDER_ON_THE_WAY',label:'On my way'},PROVIDER_ON_THE_WAY:{next:'ARRIVED',label:'Mark arrived'},ARRIVED:{next:'IN_PROGRESS',label:'Start service'},IN_PROGRESS:{next:'COMPLETED',label:'Mark work complete'}};return map[booking.status]}
  return <main className="role-workspace-page provider-booking-workspace"><header className="role-workspace-header"><a className="brand" href="/provider"><span className="brand-mark">B</span><span>Basha<span>Bondhu</span></span></a><button className="button button-quiet" onClick={onSignOut}><UserRound size={15}/> Sign out</button></header><section className="provider-workspace-content"><span className="eyebrow">PROVIDER WORKSPACE</span><h1>Good to see you, {user.fullName.split(' ')[0]}.</h1><p>Review requests in your service areas and keep customers updated as you work.</p>{error&&<div className="booking-dialog-error" role="alert">{error}</div>}<section className="provider-booking-section"><div className="provider-section-heading"><div><h2>Service requests</h2><p>Requests matching your active service areas.</p></div><span>{requests.length}</span></div>{busy?<div className="provider-booking-empty">Loading requests…</div>:requests.length?requests.map(booking=><article className="provider-booking-card" key={booking.id}><div><span className="eyebrow">{booking.bookingReference}</span><h3>{booking.serviceName||'Home service'}</h3><p>{booking.locationName} · {booking.serviceAddress}</p><small><CalendarDays size={13}/>{new Date(booking.scheduledAt).toLocaleString('en-BD',{dateStyle:'medium',timeStyle:'short'})}</small></div><button className="button button-primary" onClick={()=>void update(booking.id,'PROVIDER_ASSIGNED')}>Accept request</button></article>):<div className="provider-booking-empty">No matching requests right now.</div>}</section><section className="provider-booking-section"><div className="provider-section-heading"><div><h2>Assigned bookings</h2><p>Progress updates are recorded in the booking history.</p></div><span>{assigned.length}</span></div>{busy?<div className="provider-booking-empty">Loading assigned bookings…</div>:assigned.length?assigned.map(booking=>{const action=nextAction(booking);return <article className="provider-booking-card" key={booking.id}><div><span className="eyebrow">{booking.bookingReference}</span><h3>{booking.serviceName||'Home service'}</h3><p>{booking.serviceAddress}</p><small><Clock3 size={13}/>{booking.status.replaceAll('_',' ')}</small></div>{booking.status==='PROVIDER_ASSIGNED'&&<button className="button button-quiet" onClick={()=>{const reason=window.prompt('Reason for declining this assignment?');if(reason?.trim())void update(booking.id,'REJECTED',reason.trim())}}>Decline assignment</button>}{(booking.status==='ARRIVED'||booking.status==='IN_PROGRESS')&&<label className="provider-evidence-upload">{booking.status==='ARRIVED'?'Add before-service evidence':'Add after-service evidence'}<input type="file" accept="image/jpeg,image/png,application/pdf" onChange={event=>{const file=event.target.files?.[0];if(file)void uploadEvidence(booking.id,booking.status==='ARRIVED'?'BEFORE_SERVICE':'AFTER_SERVICE',file);event.currentTarget.value=''}}/></label>}{action&&<button className="button button-primary" onClick={()=>void update(booking.id,action.next)}>{action.label}</button>}</article>}):<div className="provider-booking-empty">Accepted jobs will appear here.</div>}</section></section></main>
}
