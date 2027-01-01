import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, Eye, EyeOff, ShieldCheck, X, Mail, LockKeyhole, UserRound, Phone } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { api, messageForError, saveFreshLoginUser, type Role } from '../../api'
import GoogleAuthButton from './GoogleAuthButton'
import './customer-auth-modal.css'

type AuthUser = { id: string; fullName: string; email: string; phone?: string | null; photoUrl?: string | null; role: Role; emailVerified: boolean; permissions?: string[] }
type AuthResponse = { accessToken: string; user: AuthUser }
type AuthMode = 'login' | 'register' | 'forgot' | 'otp' | 'reset'
type FieldName = 'name' | 'phone' | 'email' | 'password' | 'confirmPassword' | 'otp'
const OTP_RESEND_SECONDS = 60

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
  const [confirmPassword, setConfirmPassword] = useState('')
  const [code, setCode] = useState('')
  const [resetToken, setResetToken] = useState('')
  const otpRefs = useRef<Array<HTMLInputElement | null>>([])
  const [resendIn, setResendIn] = useState(0)
  const [resending, setResending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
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

  useEffect(() => {
    if (mode !== 'otp' || resendIn <= 0) return
    const timer = window.setTimeout(() => setResendIn(seconds => Math.max(0, seconds - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [mode, resendIn])

  function changeMode(next: AuthMode) {
    setMode(next)
    setError('')
    setNotice('')
    setFieldErrors({})
    if (next === 'forgot' || next === 'otp' || next === 'reset') {
      setPassword('')
      setConfirmPassword('')
      setShowPassword(false)
      setShowConfirmPassword(false)
    }
    if (next !== 'otp') {
      setCode('')
    }
    if (next !== 'reset') {
      setResetToken('')
    }
  }
  function clearFieldError(field: FieldName) { setFieldErrors(current => ({ ...current, [field]: undefined })) }

  function updateOtpDigit(index: number, raw: string) {
    const digit = raw.replace(/\D/g, '').slice(-1)
    const chars = Array.from({ length: 6 }, (_, i) => code[i] ?? ' ')
    chars[index] = digit || ' '
    const next = chars.join('').replace(/\s+$/g, '')
    setCode(next)
    clearFieldError('otp')
    setError('')
    if (digit && index < 5) otpRefs.current[index + 1]?.focus()
  }

  function handleOtpKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace') {
      const currentDigit = (code[index] ?? '').trim()
      if (!currentDigit && index > 0) {
        event.preventDefault()
        const chars = Array.from({ length: 6 }, (_, i) => code[i] ?? ' ')
        chars[index - 1] = ' '
        setCode(chars.join('').replace(/\s+$/g, ''))
        clearFieldError('otp')
        otpRefs.current[index - 1]?.focus()
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      otpRefs.current[index - 1]?.focus()
    } else if (event.key === 'ArrowRight' && index < 5) {
      event.preventDefault()
      otpRefs.current[index + 1]?.focus()
    }
  }

  function handleOtpPaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    event.preventDefault()
    setCode(pasted)
    clearFieldError('otp')
    setError('')
    const focusIndex = Math.min(pasted.length, 5)
    otpRefs.current[focusIndex]?.focus()
  }

  async function requestRecoveryCode(cleanEmail: string, isResend = false) {
    if (isResend) setResending(true)
    else setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await api.post<{ message?: string }>('/auth/password-reset/request', { email: cleanEmail })
      const serverMessage = response.data?.message || 'If this email has an account, a recovery code has been sent.'
      setCode('')
      setResetToken('')
      setPassword('')
      setConfirmPassword('')
      setFieldErrors({})
      setResendIn(OTP_RESEND_SECONDS)
      setMode('otp')
      setNotice(serverMessage)
      window.setTimeout(() => otpRefs.current[0]?.focus(), 0)
    } catch (failure) {
      setError(messageForError(failure))
    } finally {
      if (isResend) setResending(false)
      else setBusy(false)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setNotice('')
    const nextErrors: Partial<Record<FieldName, string>> = {}
    const cleanEmail = email.trim()
    const cleanOtp = code.replace(/\D/g, '')
    if (mode !== 'reset') {
      if (!cleanEmail) nextErrors.email = 'Email is required.'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) nextErrors.email = 'Enter a valid email address.'
    }
    if (mode === 'register') {
      if (!name.trim()) nextErrors.name = 'Full name is required.'
      else if (name.trim().length > 160) nextErrors.name = 'Full name must be 160 characters or fewer.'
      if (phone.trim() && !/^\+?[0-9]{8,15}$/.test(phone.trim())) nextErrors.phone = 'Use 8–15 digits, with an optional + prefix.'
      if (!password) nextErrors.password = 'Password is required.'
      else if (password.length < 12 || password.length > 72) nextErrors.password = 'Password must be 12–72 characters.'
    } else if (mode === 'login' && !password) {
      nextErrors.password = 'Password is required.'
    } else if (mode === 'otp') {
      if (!/^[0-9]{6}$/.test(cleanOtp)) nextErrors.otp = 'Enter all 6 digits of the recovery code.'
    } else if (mode === 'reset') {
      if (!password) nextErrors.password = 'New password is required.'
      else if (password.length < 12 || password.length > 72) nextErrors.password = 'Password must be 12–72 characters.'
      if (!confirmPassword) nextErrors.confirmPassword = 'Confirm your new password.'
      else if (password !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.'
    }
    if (Object.keys(nextErrors).length) { setFieldErrors(nextErrors); return }

    // Step 1: Request OTP email
    if (mode === 'forgot') {
      await requestRecoveryCode(cleanEmail, false)
      return
    }

    // Step 2: Verify OTP only — stay on OTP screen if invalid or expired
    if (mode === 'otp') {
      setBusy(true)
      try {
        const response = await api.post<{ verified: boolean; resetToken: string }>('/auth/password-reset/verify', {
          email: cleanEmail,
          otp: cleanOtp,
        })
        if (response.data?.verified && response.data.resetToken) {
          setResetToken(response.data.resetToken)
          setPassword('')
          setConfirmPassword('')
          setShowPassword(false)
          setShowConfirmPassword(false)
          setFieldErrors({})
          setMode('reset')
          setNotice('Code verified. Create your new password below.')
        } else {
          setError('The recovery code is invalid or expired.')
        }
      } catch (failure) {
        setError(messageForError(failure))
        window.setTimeout(() => otpRefs.current[0]?.focus(), 0)
      } finally {
        setBusy(false)
      }
      return
    }

    // Step 3: Set New password + Confirm password using verified resetToken
    if (mode === 'reset') {
      setBusy(true)
      try {
        await api.post('/auth/password-reset/confirm', {
          email: cleanEmail,
          resetToken,
          newPassword: password,
        })
        setMode('login')
        setCode('')
        setResetToken('')
        setPassword('')
        setConfirmPassword('')
        setShowPassword(false)
        setShowConfirmPassword(false)
        setResendIn(0)
        setFieldErrors({})
        setNotice('Password updated. Sign in with your new password.')
      } catch (failure) {
        setError(messageForError(failure))
      } finally {
        setBusy(false)
      }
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

  async function signInWithGoogle(idToken: string) {
    setError(''); setNotice(''); setFieldErrors({})
    sessionStorage.removeItem('bb_access_token')
    setBusy(true)
    try {
      const response = await api.post<AuthResponse>('/auth/google', { idToken })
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
      setError(messageForError(failure))
    } finally {
      setBusy(false)
    }
  }

  const isRecovery = mode === 'forgot' || mode === 'otp' || mode === 'reset'

  return <div className="customer-auth-backdrop" role="presentation" aria-busy={busy || resending} onMouseDown={event => { if (!busy && !resending && event.target === event.currentTarget) onClose() }}>
    <section className="customer-auth-modal" role="dialog" aria-modal="true" aria-labelledby="customer-auth-title">
      <header className="customer-auth-tabs">
          {mode === 'login' || mode === 'register' ? <>
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')}>Sign in</button>
          <button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => changeMode('register')}>Sign up</button>
        </> : <button type="button" className="customer-auth-back" onClick={() => changeMode(mode === 'otp' ? 'forgot' : mode === 'reset' ? 'forgot' : 'login')}><ArrowLeft size={15}/>{mode === 'otp' ? 'Back' : 'Sign in'}</button>}
        <button type="button" className="customer-auth-close" aria-label="Close sign in" onClick={onClose}><X size={20}/></button>
      </header>
      <div className={`customer-auth-body${mode === 'otp' ? ' is-otp' : ''}${isRecovery ? ' is-recovery' : ''}`}>
        {mode === 'forgot' && <><h2 id="customer-auth-title">Reset your password</h2><p className="customer-auth-intro">Enter the email address linked to your account and we will send a 6-digit recovery code.</p></>}
        {mode === 'otp' && <><h2 id="customer-auth-title">Verify your email</h2><p className="customer-auth-intro">Enter the 6-digit code sent to <b>{email.trim() || 'your email address'}</b>.</p></>}
        {mode === 'reset' && <><h2 id="customer-auth-title">Set a new password</h2><p className="customer-auth-intro">Create a strong password for <b>{email.trim()}</b>.</p></>}
        {mode === 'login' && demoAccounts.length > 0 && <div className="customer-demo-logins"><div><b>Quick test login</b><small>Choose a role to fill both fields</small></div><nav aria-label="Demo login roles">{demoAccounts.map(account => <button type="button" key={account.role} onClick={() => { setEmail(account.email); setPassword(account.password); setError(''); setNotice(''); setFieldErrors({}) }}>{account.role}</button>)}</nav></div>}
        <form className="customer-auth-form" autoComplete="off" noValidate onSubmit={event => void submit(event)}>
          {mode === 'register' && <><AuthField label="Full name" icon={<UserRound size={17}/>} error={fieldErrors.name}><input autoComplete="name" value={name} onChange={event => { setName(event.target.value); clearFieldError('name') }} placeholder="Your name" maxLength={160}/></AuthField><AuthField label={<>Phone number <small>Optional</small></>} icon={<Phone size={17}/>} error={fieldErrors.phone}><input autoComplete="tel" type="tel" value={phone} onChange={event => { setPhone(event.target.value); clearFieldError('phone') }} placeholder="01XXXXXXXXX" maxLength={16}/></AuthField></>}
          {(mode === 'login' || mode === 'register' || mode === 'forgot') && <AuthField label="Email address" icon={<Mail size={17}/>} error={fieldErrors.email}><input name="account-email" autoComplete="off" autoCapitalize="none" spellCheck={false} inputMode="email" type="text" value={email} onChange={event => { setEmail(event.target.value); clearFieldError('email') }} placeholder="you@example.com" maxLength={mode === 'register' || mode === 'forgot' ? 254 : undefined}/></AuthField>}
          {(mode === 'login' || mode === 'register') && <AuthField label="Password" icon={<LockKeyhole size={17}/>} error={fieldErrors.password}><div className="customer-auth-password"><input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} type={showPassword ? 'text' : 'password'} value={password} onChange={event => { setPassword(event.target.value); clearFieldError('password') }} maxLength={mode === 'register' ? 72 : undefined} placeholder={mode === 'register' ? '12–72 characters' : 'Enter your password'}/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></AuthField>}
          {mode === 'otp' && <fieldset className={`customer-otp-fieldset${fieldErrors.otp ? ' is-invalid' : ''}`} disabled={busy || resending}>
            <legend>Six-digit code</legend>
            <div className="customer-otp-boxes" role="group" aria-label="Six-digit verification code">
              {Array.from({ length: 6 }, (_, index) => {
                const char = code[index] && code[index] !== ' ' ? code[index] : ''
                return <input
                  key={index}
                  ref={element => { otpRefs.current[index] = element }}
                  aria-label={`Code digit ${index + 1}`}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={1}
                  value={char}
                  onPaste={handleOtpPaste}
                  onKeyDown={event => handleOtpKeyDown(index, event)}
                  onChange={event => updateOtpDigit(index, event.target.value)}
                />
              })}
            </div>
            {fieldErrors.otp ? <small className="customer-auth-field-error" role="alert">{fieldErrors.otp}</small> : <small>Code expires in 10 minutes. You can paste all 6 digits.</small>}
          </fieldset>}
          {mode === 'reset' && <>
            <AuthField label="New password" icon={<LockKeyhole size={17}/>} error={fieldErrors.password}><div className="customer-auth-password"><input autoComplete="new-password" type={showPassword ? 'text' : 'password'} value={password} onChange={event => { setPassword(event.target.value); clearFieldError('password') }} maxLength={72} placeholder="12–72 characters"/><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></AuthField>
            <AuthField label="Confirm password" icon={<LockKeyhole size={17}/>} error={fieldErrors.confirmPassword}><div className="customer-auth-password"><input autoComplete="new-password" type={showConfirmPassword ? 'text' : 'password'} value={confirmPassword} onChange={event => { setConfirmPassword(event.target.value); clearFieldError('confirmPassword') }} maxLength={72} placeholder="Re-enter your new password"/><button type="button" aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'} onClick={() => setShowConfirmPassword(value => !value)}>{showConfirmPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></AuthField>
          </>}
          {mode === 'login' && <button type="button" className="customer-auth-forgot" onClick={() => changeMode('forgot')}>Forgot password?</button>}
          {error && <p className="customer-auth-error" role="alert">{error}</p>}
          {notice && <p className="customer-auth-notice" role="status">{notice}</p>}
          <button className="customer-auth-submit" disabled={busy || resending}>{busy ? (mode === 'otp' ? 'Verifying…' : 'Please wait…') : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send recovery code' : mode === 'otp' ? 'Verify code' : 'Update password'}</button>
        </form>
        {mode === 'otp' && <button type="button" className="customer-otp-resend" disabled={busy || resending || resendIn > 0} onClick={() => void requestRecoveryCode(email.trim(), true)}>{resending ? 'Sending…' : resendIn > 0 ? <>Resend code <span>in {resendIn}s</span></> : 'Resend code'}</button>}
        {(mode === 'login' || mode === 'register') && <div className="customer-auth-social"><p>By continuing, you agree to our Terms of Service and Privacy Policy.</p><div className="customer-auth-divider"><span>Or continue with Google</span></div><GoogleAuthButton text={mode === 'register' ? 'signup_with' : 'continue_with'} disabled={busy} onCredential={token => void signInWithGoogle(token)} onMissingConfig={() => setNotice('Google sign-in is not configured yet. Set VITE_GOOGLE_CLIENT_ID in the frontend environment and GOOGLE_CLIENT_ID in the backend.')}/></div>}
      </div>
      <footer className="customer-auth-footer"><ShieldCheck size={14}/>Your account access follows your assigned role.</footer>
    </section>
    {busy && (mode === 'login' || mode === 'register') && <div className="auth-transition" role="status" aria-live="polite"><div className="auth-transition-card"><span className="auth-transition-mark">B</span><span className="spinner"/><div><b>{mode === 'login' ? 'Signing you in' : 'Creating your account'}</b><small>Loading your dashboard…</small></div><div className="auth-transition-progress"><i/></div></div></div>}
  </div>
}

function AuthField({ label, icon, error, children }: { label: ReactNode; icon: ReactNode; error?: string; children: ReactNode }) {
  return <label className="customer-auth-labelled-field">{label}<div className={`customer-auth-field${error ? ' is-invalid' : ''}`}>{icon}{children}</div>{error && <small className="customer-auth-field-error" role="alert">{error}</small>}</label>
}
