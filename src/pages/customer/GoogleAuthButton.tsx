import { useEffect, useRef, useState } from 'react'

type GoogleCredentialResponse = { credential: string }
type GoogleButtonOptions = {
  theme: 'outline'
  size: 'large'
  width: number
  text: 'continue_with' | 'signin_with' | 'signup_with'
  shape?: 'rectangular' | 'pill'
}
type GoogleWindow = Window & {
  google?: {
    accounts: {
      id: {
        initialize(options: { client_id: string; callback: (response: GoogleCredentialResponse) => void }): void
        renderButton(element: HTMLElement, options: GoogleButtonOptions): void
      }
    }
  }
}

export default function GoogleAuthButton({
  text = 'continue_with',
  disabled = false,
  onCredential,
  onMissingConfig,
}: {
  text?: 'continue_with' | 'signin_with' | 'signup_with'
  disabled?: boolean
  onCredential: (idToken: string) => void
  onMissingConfig?: () => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const callbackRef = useRef(onCredential)
  callbackRef.current = onCredential
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
  const [scriptFailed, setScriptFailed] = useState(false)

  useEffect(() => {
    if (!clientId || !containerRef.current) return
    let cancelled = false
    const mount = () => {
      const gsi = (window as GoogleWindow).google
      if (cancelled || !gsi || !containerRef.current) return
      containerRef.current.innerHTML = ''
      const width = Math.max(240, Math.min(364, Math.floor(containerRef.current.clientWidth || 340)))
      gsi.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response?.credential) callbackRef.current(response.credential)
        },
      })
      gsi.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        width,
        text,
        shape: 'rectangular',
      })
    }

    const gsi = (window as GoogleWindow).google
    if (gsi) {
      mount()
    } else {
      const existing = document.querySelector<HTMLScriptElement>('script[data-google-identity]')
      const onError = () => { if (!cancelled) setScriptFailed(true) }
      if (existing) {
        existing.addEventListener('load', mount, { once: true })
        existing.addEventListener('error', onError, { once: true })
      } else {
        const script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client'
        script.async = true
        script.defer = true
        script.dataset.googleIdentity = 'true'
        script.addEventListener('load', mount, { once: true })
        script.addEventListener('error', onError, { once: true })
        document.head.appendChild(script)
      }
    }
    return () => { cancelled = true }
  }, [clientId, text])

  if (!clientId || scriptFailed) {
    return (
      <button
        type="button"
        className="customer-google-button"
        disabled={disabled}
        onClick={() => onMissingConfig?.()}
      >
        <GoogleMark />
        Continue with Google
      </button>
    )
  }

  return (
    <div className={`customer-google-gsi${disabled ? ' is-disabled' : ''}`} aria-disabled={disabled}>
      <div ref={containerRef} />
    </div>
  )
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20">
      <path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z" />
      <path fill="#4A90E2" d="M12.6 27.7a12 12 0 0 1 0-7.4v-5.2H5.8a20 20 0 0 0 0 17.8l6.8-5.2Z" />
      <path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.1l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z" />
    </svg>
  )
}
