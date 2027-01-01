import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api, messageForError, saveFreshLoginUser, type Role } from '../../api'
import './admin-google-login.css'

type GoogleCredentialResponse = { credential: string }
type GoogleIdentity = {
  initialize(options: { client_id: string; callback: (response: GoogleCredentialResponse) => void }): void
  renderButton(element: HTMLElement, options: { theme: 'outline'; size: 'large'; width: number; text: 'continue_with' }): void
}
declare global { interface Window { google?: { accounts: { id: GoogleIdentity } } } }

type AdminAuthResponse = { accessToken: string; user: { id: string; fullName: string; email: string; phone: string | null; photoUrl: string | null; role: Role; emailVerified: boolean; permissions: string[] } }

export default function AdminGoogleLogin() {
  const navigate = useNavigate()
  const buttonRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  useEffect(() => {
    if (!clientId || !buttonRef.current) return
    let cancelled = false
    const mount = () => {
      if (cancelled || !window.google || !buttonRef.current) return
      window.google.accounts.id.initialize({ client_id: clientId, callback: response => {
        setBusy(true); setError('')
        void api.post<AdminAuthResponse>('/auth/admin/google', { idToken: response.credential })
          .then(({ data }) => {
            if (data.user.role !== 'ADMIN') throw new Error('This account is not authorized for admin access.')
            sessionStorage.setItem('bb_access_token', data.accessToken)
            saveFreshLoginUser(data.accessToken, data.user)
            navigate('/admin', { replace: true })
          })
          .catch(failure => setError(messageForError(failure)))
          .finally(() => setBusy(false))
      } })
      window.google.accounts.id.renderButton(buttonRef.current, { theme: 'outline', size: 'large', width: 340, text: 'continue_with' })
    }
    if (window.google) mount()
    else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-google-identity]')
      if (existing) existing.addEventListener('load', mount, { once: true })
      else {
        const script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client'; script.async = true; script.defer = true
        script.dataset.googleIdentity = 'true'; script.addEventListener('load', mount, { once: true }); document.head.appendChild(script)
      }
    }
    return () => { cancelled = true }
  }, [clientId, navigate])

  if (sessionStorage.getItem('bb_access_token')) return <Navigate to="/admin" replace />
  return <main className="login-page unified-login-page admin-google-login-page">
    <section className="login-panel unified-login-panel">
      <a className="brand brand-login" href="/"><span className="brand-mark">B</span><span>Basha<span>Bondhu</span></span></a>
      <div className="login-copy"><span className="eyebrow">ADMIN WORKSPACE</span><h1>Admin sign in.</h1><p>Continue with the Google account assigned to your active administrator account.</p></div>
      <div className="admin-google-button" ref={buttonRef} aria-busy={busy} />
      {!clientId && <p className="form-error" role="alert">Google sign-in is not configured. Set VITE_GOOGLE_CLIENT_ID in the frontend environment.</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {busy && <p className="admin-google-status" role="status">Verifying your administrator account…</p>}
      <p className="admin-google-note">Only an existing active admin account can sign in. Google accounts cannot create or upgrade admin access.</p>
      <a className="unified-login-switch" href="/login">Return to account sign in</a>
    </section>
  </main>
}
