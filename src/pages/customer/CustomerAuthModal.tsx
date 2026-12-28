import { useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, Eye, EyeOff, ShieldCheck, X, Mail, LockKeyhole, UserRound, Phone } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { api, messageForError, saveFreshLoginUser, type Role } from '../../api'
import './customer-auth-modal.css'

type AuthUser = { id: string; fullName: string; email: string; phone?: string | null; photoUrl?: string | null; role: Role; emailVerified: boolean; permissions?: string[] }
type AuthResponse = { accessToken: string; user: AuthUser }
type AuthMode = 'login' | 'register' | 'forgot' | 'otp'
type FieldName = 'name' | 'phone' | 'email' | 'password'

function destination(role: Role) {
  const routes: Record<Role, string> = { ADMIN: '/admin', CUSTOMER: '/customer', PROVIDER: '/provider', SERVICE_MANAGER: '/service-manager', REGIONAL_OPERATOR: '/regional-operator', SUPPORT_AGENT: '/support' }
  return routes[role]
}

export default function CustomerAuthModal({ initialMode = 'login', onClose }: { initialMode?: 'login' | 'register'; onClose: () => void }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const otpRefs = useRef<Array<HTMLInputElement | null>>([])
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(() => sessionStorage.getItem('bb_session_expired_notice') === '1' ? 'Your session expired. Sign in to continue.' : '')
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({})
  const demoAccounts = import.meta.env.DEV ? [
    { role: 'Customer', email: import.meta.env.VITE_DEMO_CUSTOMER_EMAIL, password: import.meta.env.VITE_DEMO_CUSTOMER_PASSWORD },
    { role: 'Provider', email: import.meta.env.VITE_DEMO_PROVIDER_EMAIL, password: import.meta.env.VITE_DEMO_PROVIDER_PASSWORD },
    { role: 'Service manager', email: import.meta.env.VITE_DEMO_SERVICE_MANAGER_EMAIL, password: import.meta.env.VITE_DEMO_SERVICE_MANAGER_PASSWORD },
    { role: 'Regional operator', email: import.meta.env.VITE_DEMO_REGIONAL_OPERATOR_EMAIL, password: import.meta.env.VITE_DEMO_REGIONAL_OPERATOR_PASSWORD },
    { role: 'Support agent', email: import.meta.env.VITE_DEMO_SUPPORT_AGENT_EMAIL, password: import.meta.env.VITE_DEMO_SUPPORT_AGENT_PASSWORD },
    { role: 'Admin', email: import.meta.env.VITE_DEMO_ADMIN_EMAIL, password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD },
  ].filter((account): account is { role: string; email: string; password: string } => Boolean(account.email && account.password)) : []

  function changeMode(next: AuthMode) { setMode(next); setError(''); setNotice(''); setFieldErrors({}) }
  function clearFieldError(field: FieldName) { setFieldErrors(current => ({ ...current, [field]: undefined })) }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setNotice('')
    const nextErrors: Partial<Record<FieldName, string>> = {}
    const cleanEmail = email.trim()
    if (!cleanEmail) nextErrors.email = 'Email is required.'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) nextErrors.email = 'Enter a valid email address.'
    if (mode === 'register') {
      if (!name.trim()) nextErrors.name = 'Full name is required.'
      else if (name.trim().length > 160) nextErrors.name = 'Full name must be 160 characters or fewer.'
      if (phone.trim() && !/^\+?[0-9]{8,15}$/.test(phone.trim())) nextErrors.phone = 'Use 8–15 digits, with an optional + prefix.'
      if (!password) nextErrors.password = 'Password is required.'
      else if (password.length < 12 || password.length > 72) nextErrors.password = 'Password must be 12–72 characters.'
    } else if (mode === 'login' && !password) nextErrors.password = 'Password is required.'
    if (Object.keys(nextErrors).length) { setFieldErrors(nextErrors); return }
    if (mode === 'forgot') {
      changeMode('otp')
      setNotice('Email OTP password recovery is not connected yet. No code has been sent. Contact support to recover this account.')
      return
    }
    if (mode === 'otp') {
      setNotice('OTP verification is not available until the email verification service is connected.')
      return
    }
    if (mode === 'login') sessionStorage.removeItem('bb_access_token')
    setBusy(true)
    try {
      const response = mode === 'login'
        ? await api.post<AuthResponse>('/auth/login', { email: cleanEmail, password })
        : await api.post<AuthResponse>('/auth/register', { fullName: name.trim(), email: cleanEmail, password, phone: phone.trim() || null })
      sessionStorage.setItem('bb_access_token', response.data.accessToken)
      saveFreshLoginUser(response.data.accessToken, response.data.user)
      const defaultDestination = destination(response.data.user.role)
      const resumePath = sessionStorage.getItem('bb_resume_after_login')
      const rolePath = defaultDestination === '/customer' ? '/customer/' : `${defaultDestination}/`
      const safeResumePath = mode === 'login' && resumePath?.startsWith(rolePath) ? resumePath : null
      sessionStorage.removeItem('bb_resume_after_login')
      sessionStorage.removeItem('bb_session_expired_notice')
      onClose()
      navigate(safeResumePath ?? defaultDestination, { replace: true })
    } catch (failure) {
      const backendMessage = messageForError(failure)
      setError(mode === 'login' && backendMessage === 'Invalid credentials' ? 'Email or password is incorrect. Check both and try again.' : backendMessage)
    }
    finally { setBusy(false) }
  }

  return <div className="customer-auth-backdrop" role="presentation" aria-busy={busy} onMouseDown={event => { if (!busy && event.target === event.currentTarget) onClose() }}>
    <section className="customer-auth-modal" role="dialog" aria-modal="true" aria-labelledby="customer-auth-title">
      <header className="customer-auth-tabs">
          {mode === 'login' || mode === 'register' ? <>
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')}>Sign in</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => changeMode('register')}>Sign up</button>
        </> : <button type="button" className="customer-auth-back" onClick={() => changeMode(mode === 'otp' ? 'forgot' : 'login')}><ArrowLeft size={15}/>{mode === 'otp' ? 'Back' : 'Sign in'}</button>}
        <button type="button" className="customer-auth-close" aria-label="Close sign in" onClick={onClose}><X size={20}/></button>
      </header>
      <div className={`customer-auth-body${mode === 'otp' ? ' is-otp' : ''}`}>
        {mode === 'otp' && <><h2 id="customer-auth-title">Verify your email</h2><p className="customer-auth-intro">Email OTP is not connected yet. No code was sent to {email || 'your email address'}.</p></>}
        {mode === 'login' && demoAccounts.length > 0 && <div className="customer-demo-logins"><div><b>Quick test login</b><small>Choose a role to fill both fields</small></div><nav aria-label="Demo login roles">{demoAccounts.map(account => <button type="button" key={account.role} onClick={() => { setEmail(account.email); setPassword(account.password); setError(''); setNotice(''); setFieldErrors({}) }}>{account.role}</button>)}</nav></div>}
        <form className="customer-auth-form" autoComplete="off" noValidate onSubmit={event => void submit(event)}>
          {mode === 'register' && <><AuthField label="Full name" icon={<UserRound size={17}/>} error={fieldErrors.name}><input autoComplete="name" value={name} onChange={event => { setName(event.target.value); clearFieldError('name') }} placeholder="Your name" maxLength={160}/></AuthField><AuthField label={<>Phone number <small>Optional</small></>} icon={<Phone size={17}/>} error={fieldErrors.phone}><input autoComplete="tel" type="tel" value={phone} onChange={event => { setPhone(event.target.value); clearFieldError('phone') }} placeholder="01XXXXXXXXX" maxLength={16}/></AuthField></>}
          {mode !== 'otp' && <AuthField label="Email address" icon={<Mail size={17}/>} error={fieldErrors.email}><input name="account-email" autoComplete="off" autoCapitalize="none" spellCheck={false} inputMode="email" type="text" value={email} onChange={event => { setEmail(event.target.value); clearFieldError('email') }} placeholder="you@example.com" maxLength={mode === 'register' ? 254 : undefined}/></AuthField>}
          {(mode === 'login' || mode === 'register') && <AuthField label="Password" icon={<LockKeyhole size={17}/>} error={fieldErrors.password}><div className="customer-auth-password"><input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type={showPassword ? 'text' : 'password'} value={password} onChange={event => { setPassword(event.target.value); clearFieldError('password') }} maxLength={mode === 'register' ? 72 : undefined} placeholder={mode === 'register' ? '12–72 characters' : 'Enter your password'}/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></AuthField>}
          {mode === 'otp' && <fieldset className="customer-otp-fieldset" disabled><legend>Six-digit code</legend><div className="customer-otp-boxes" role="group" aria-label="Six-digit verification code">{Array.from({ length: 6 }, (_, index) => <input key={index} ref={element => { otpRefs.current[index] = element }} aria-label={`Code digit ${index + 1}`} inputMode="numeric" autoComplete={index === 0 ? 'one-time-code' : 'off'} maxLength={1} value={code[index] || ''} onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Backspace' && !code[index] && index > 0) otpRefs.current[index - 1]?.focus() }} onChange={event => { const digit = event.target.value.replace(/\D/g, '').slice(-1); const next = code.split(''); next[index] = digit; const value = next.join('').slice(0, 6); setCode(value); if (digit && index < 5) otpRefs.current[index + 1]?.focus() }} />)}</div><small>Email delivery must be configured before a code can be sent.</small></fieldset>}
          {mode === 'login' && <button type="button" className="customer-auth-forgot" onClick={() => changeMode('forgot')}>Forgot password?</button>}
          {error && <p className="customer-auth-error" role="alert">{error}</p>}
          {notice && <p className="customer-auth-notice" role="status">{notice}</p>}
          <button className="customer-auth-submit" disabled={busy || mode === 'otp'}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Continue' : 'Verify code'}</button>
        </form>
        {mode === 'otp' && <button type="button" className="customer-otp-resend" disabled>Resend code <span>available when email OTP is enabled</span></button>}
        {(mode === 'login' || mode === 'register') && <div className="customer-auth-social"><p>By continuing, you agree to our Terms of Service and Privacy Policy.</p><div className="customer-auth-divider"><span>Or continue with Google</span></div><button type="button" className="customer-google-button" onClick={() => setNotice('Google sign-in is not connected to this project yet. Use your email and password for now.')}><GoogleMark/>Continue with Google</button></div>}
      </div>
      <footer className="customer-auth-footer"><ShieldCheck size={14}/>Your account access follows your assigned role.</footer>
    </section>
    {busy && (mode === 'login' || mode === 'register') && <div className="auth-transition" role="status" aria-live="polite"><div className="auth-transition-card"><span className="auth-transition-mark">B</span><span className="spinner"/><div><b>{mode === 'login' ? 'Signing you in' : 'Creating your account'}</b><small>Loading your dashboard…</small></div><div className="auth-transition-progress"><i/></div></div></div>}
  </div>
}

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z"/><path fill="#4A90E2" d="M12.6 27.7a12 12 0 0 1 0-7.4v-5.2H5.8a20 20 0 0 0 0 17.8l6.8-5.2Z"/><path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z"/></svg>
}

function AuthField({ label, icon, error, children }: { label: ReactNode; icon: ReactNode; error?: string; children: ReactNode }) {
  return <label className="customer-auth-labelled-field">{label}<div className={`customer-auth-field${error ? ' is-invalid' : ''}`}>{icon}{children}</div>{error && <small className="customer-auth-field-error" role="alert">{error}</small>}</label>
}
