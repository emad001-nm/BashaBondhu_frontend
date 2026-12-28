import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  Briefcase,
  CalendarDays,
  ChevronDown,
  Globe,
  Headphones,
  House,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  Sparkles,
  UserRound,
  UsersRound,
  Wrench,
  X,
} from 'lucide-react'
import { api, cachedGet, type AdminBooking, type Page, type PublicLocation } from '../../api'
import { initialsOf, type PublicAnnouncement } from './homepageData'
import { COPY, type SiteLanguage } from './homepageI18n'

export interface HeaderUser {
  id: string
  fullName: string
  email: string
  role: string
  emailVerified: boolean
}

export default function CustomerHeader({
  lang,
  onToggleLang,
  divisions,
  divisionId,
  onChangeDivision,
  onOpenAuth,
  announcements = [],
}: {
  lang: SiteLanguage
  onToggleLang: () => void
  divisions?: PublicLocation[]
  divisionId?: string
  onChangeDivision?: (id: string) => void
  onOpenAuth: (mode: 'login' | 'register') => void
  announcements?: PublicAnnouncement[]
}) {
  const navigate = useNavigate()
  const location = useLocation()
  const t = COPY[lang]

  const [menuOpen, setMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [user, setUser] = useState<HeaderUser | null>(null)
  const [activeBookings, setActiveBookings] = useState(0)
  const notifRef = useRef<HTMLDivElement | null>(null)
  const profileRef = useRef<HTMLDivElement | null>(null)
  const token = Boolean(sessionStorage.getItem('bb_access_token'))

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  useEffect(() => {
    if (!token) {
      setUser(null)
      setActiveBookings(0)
      return
    }
    let live = true
    api
      .get<HeaderUser>('/auth/me')
      .then(({ data }) => {
        if (!live) return
        setUser(data)
        if (data.role === 'CUSTOMER') {
          api
            .get<AdminBooking[]>('/bookings/mine')
            .then((res) => {
              if (!live) return
              setActiveBookings(
                res.data.filter((b) => !['CLOSED', 'CANCELLED', 'REJECTED', 'EXPIRED'].includes(b.status)).length,
              )
            })
            .catch(() => {})
        }
      })
      .catch(() => {
        if (live) setUser(null)
      })
    return () => {
      live = false
    }
  }, [token])

  const path = location.pathname
  const notifCount = announcements.length + (activeBookings > 0 ? 1 : 0)

  function prefetchServices() {
    const divisionId = localStorage.getItem('bb_division_id') || ''
    void cachedGet<Page<unknown>>('/services/catalog', {
      ...(divisionId ? { locationId: divisionId } : {}),
      availableOnly: false,
      sort: 'POPULARITY',
      page: 0,
      size: 12,
    }, 60_000).catch(() => {})
  }

  function signOut() {
    sessionStorage.removeItem('bb_access_token')
    setUser(null)
    setActiveBookings(0)
    setProfileOpen(false)
    navigate('/', { replace: true })
  }

  return (
    <>
      <header className="bb-header">
        <div className="bb-header-inner">
          <Link className="bb-brand" to="/">
            <span className="bb-brand-mark" aria-hidden="true">
              <House size={18} strokeWidth={2.2} />
            </span>
            <span className="bb-brand-text">
              <strong>Basha<span>Bondhu</span></strong>
              <small>{t.brandTagline}</small>
            </span>
          </Link>

          <nav className="bb-nav" aria-label="Main navigation">
            <Link to="/" className={path === '/' ? 'is-current' : ''}>{t.nav.home}</Link>
            <Link to={`/services${localStorage.getItem('bb_division_id') ? `?divisionId=${encodeURIComponent(localStorage.getItem('bb_division_id') || '')}` : ''}`} className={path.startsWith('/services') ? 'is-current' : ''} onMouseEnter={prefetchServices} onFocus={prefetchServices}>{t.nav.services}</Link>
            <Link to="/providers" className={path.startsWith('/providers') ? 'is-current' : ''}>{t.nav.professionals}</Link>
            <a href="/#how-it-works">{t.nav.howItWorks}</a>
            <a href="/#become-provider">{t.nav.becomeProvider}</a>
            <a href="/#contact">{t.nav.contact}</a>
          </nav>

          <div className="bb-header-actions">
            {divisions && onChangeDivision && (
              <label className="bb-loc-pill" title={t.nav.chooseLocation}>
                <MapPin size={13} />
                <select
                  aria-label={t.nav.chooseLocation}
                  value={divisionId || ''}
                  onChange={(e) => onChangeDivision(e.target.value)}
                >
                  <option value="">{t.nav.allLocations}</option>
                  {divisions.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
                <ChevronDown size={12} className="bb-loc-chevron" />
              </label>
            )}

            <button type="button" className="bb-lang-btn" aria-label={t.nav.langAria} onClick={onToggleLang}>
              <Globe size={13} />
              <span>{t.nav.langToggle}</span>
            </button>

            {user ? (
              <>
                <div className="bb-dropdown-wrap" ref={notifRef}>
                  <button
                    type="button"
                    className="bb-icon-btn"
                    aria-label={t.nav.notifications}
                    onClick={() => { setNotifOpen((v) => !v); setProfileOpen(false) }}
                  >
                    <Bell size={16} />
                    {notifCount > 0 && <span className="bb-notif-badge">{notifCount}</span>}
                  </button>
                  {notifOpen && (
                    <div className="bb-popover bb-notif-popover" role="menu">
                      <div className="bb-popover-head"><b>{t.nav.notifications}</b></div>
                      {activeBookings > 0 && (
                        <Link className="bb-notif-item is-highlight" to="/customer/bookings" onClick={() => setNotifOpen(false)}>
                          <CalendarDays size={15} />
                          <span>{t.nav.activeBookingsNote(activeBookings)}</span>
                        </Link>
                      )}
                      {announcements.length > 0 ? (
                        announcements.slice(0, 4).map((note) => (
                          <div key={note.id} className="bb-notif-item">
                            <Sparkles size={14} />
                            <div>
                              <strong>{note.title}</strong>
                              <p>{note.body.slice(0, 90)}{note.body.length > 90 ? '…' : ''}</p>
                            </div>
                          </div>
                        ))
                      ) : activeBookings === 0 ? (
                        <p className="bb-popover-empty">{t.nav.noNotifications}</p>
                      ) : null}
                    </div>
                  )}
                </div>

                <div className="bb-dropdown-wrap" ref={profileRef}>
                  <button
                    type="button"
                    className="bb-profile-btn"
                    onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false) }}
                  >
                    <span className="bb-avatar-sm">{initialsOf(user.fullName)}</span>
                    <span className="bb-profile-label">{user.fullName.split(' ')[0]}</span>
                    <ChevronDown size={13} />
                  </button>
                  {profileOpen && (
                    <div className="bb-popover bb-profile-popover" role="menu">
                      <div className="bb-profile-popover-head">
                        <b>{user.fullName}</b>
                        <small>{user.email}</small>
                      </div>
                      <Link to={user.role === 'CUSTOMER' ? '/customer' : '/admin'} onClick={() => setProfileOpen(false)}>
                        <LayoutDashboard size={15} /> {t.nav.overview}
                      </Link>
                      {user.role === 'CUSTOMER' && (
                        <>
                          <Link to="/customer/bookings" onClick={() => setProfileOpen(false)}>
                            <CalendarDays size={15} /> {t.nav.myBookings}
                          </Link>
                          <Link to="/customer/services" onClick={() => setProfileOpen(false)}>
                            <Wrench size={15} /> {t.nav.browseServices}
                          </Link>
                        </>
                      )}
                      <button type="button" className="bb-popover-danger" onClick={signOut}>
                        <LogOut size={15} /> {t.nav.signOut}
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bb-auth-pair">
                <button type="button" className="bb-btn bb-btn-ghost bb-btn-sm" onClick={() => onOpenAuth('login')}>
                  {t.nav.login}
                </button>
                <button type="button" className="bb-btn bb-btn-primary bb-btn-sm" onClick={() => onOpenAuth('register')}>
                  {t.nav.register}
                </button>
              </div>
            )}

            <button
              type="button"
              className="bb-menu-toggle"
              aria-label={menuOpen ? t.nav.menuClose : t.nav.menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="bb-drawer-wrap" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="bb-drawer-scrim" aria-label={t.nav.menuClose} onClick={() => setMenuOpen(false)} />
          <aside className="bb-drawer">
            <div className="bb-drawer-head">
              <span className="bb-brand">
                <span className="bb-brand-mark"><House size={17} /></span>
                <span className="bb-brand-text">
                  <strong>Basha<span>Bondhu</span></strong>
                  <small>{t.brandTagline}</small>
                </span>
              </span>
              <button type="button" className="bb-icon-btn" aria-label={t.nav.menuClose} onClick={() => setMenuOpen(false)}>
                <X size={17} />
              </button>
            </div>

            <button
              type="button"
              className="bb-drawer-account"
              onClick={() => {
                setMenuOpen(false)
                if (user) navigate(user.role === 'CUSTOMER' ? '/customer' : '/admin')
                else onOpenAuth('login')
              }}
            >
              <span className="bb-avatar-sm">{user ? initialsOf(user.fullName) : <UserRound size={15} />}</span>
              <div>
                <b>{user ? user.fullName : t.nav.drawerAccountGuest}</b>
                <small>{user ? t.nav.drawerAccountUser : t.nav.drawerAccountGuestSub}</small>
              </div>
              <ArrowRight size={14} />
            </button>

            <nav className="bb-drawer-nav">
              <Link to="/" onClick={() => setMenuOpen(false)}><House size={16} />{t.nav.home}</Link>
              <Link to="/services" onClick={() => setMenuOpen(false)}><Wrench size={16} />{t.nav.services}</Link>
              <Link to="/providers" onClick={() => setMenuOpen(false)}><UsersRound size={16} />{t.nav.professionals}</Link>
              <a href="/#how-it-works" onClick={() => setMenuOpen(false)}><CalendarDays size={16} />{t.nav.howItWorks}</a>
              <a href="/#become-provider" onClick={() => setMenuOpen(false)}><Briefcase size={16} />{t.nav.becomeProvider}</a>
              <a href="/#contact" onClick={() => setMenuOpen(false)}><Headphones size={16} />{t.nav.contact}</a>
            </nav>

            <div className="bb-drawer-controls">
              {divisions && onChangeDivision && (
                <label className="bb-drawer-loc">
                  <MapPin size={14} />
                  <select value={divisionId || ''} onChange={(e) => onChangeDivision(e.target.value)} aria-label={t.nav.chooseLocation}>
                    <option value="">{t.nav.allLocations}</option>
                    {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </label>
              )}
              <button type="button" className="bb-lang-btn" onClick={onToggleLang}>
                <Globe size={13} />
                <span>{t.nav.langToggle}</span>
              </button>
            </div>

            {!user ? (
              <div className="bb-drawer-auth">
                <button type="button" className="bb-btn bb-btn-ghost" onClick={() => { setMenuOpen(false); onOpenAuth('login') }}>{t.nav.login}</button>
                <button type="button" className="bb-btn bb-btn-primary" onClick={() => { setMenuOpen(false); onOpenAuth('register') }}>{t.nav.register}</button>
              </div>
            ) : (
              <button type="button" className="bb-btn bb-btn-outline" onClick={() => { setMenuOpen(false); signOut() }}>
                <LogOut size={15} /> {t.nav.signOut}
              </button>
            )}
          </aside>
        </div>
      )}

      <nav className="bb-bottom-nav" aria-label="Quick navigation">
        <Link to="/" className={path === '/' ? 'is-active' : ''}><House size={18} /><span>{t.mobileNav.home}</span></Link>
        <Link to="/services" className={path.startsWith('/services') ? 'is-active' : ''}><Search size={18} /><span>{t.mobileNav.services}</span></Link>
        <Link to="/providers" className={path.startsWith('/providers') ? 'is-active' : ''}><UsersRound size={18} /><span>{t.mobileNav.providers}</span></Link>
        {user ? (
          <Link to={user.role === 'CUSTOMER' ? '/customer' : '/admin'}><UserRound size={18} /><span>{t.mobileNav.account}</span></Link>
        ) : (
          <button type="button" onClick={() => onOpenAuth('login')}><UserRound size={18} /><span>{t.mobileNav.account}</span></button>
        )}
      </nav>
    </>
  )
}
