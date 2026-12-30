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
  Info,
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
import { api, cachedGet, prefetchGet, readCachedSync, type AdminBooking, type PublicLocation } from '../../api'
import { initialsOf, type PublicAnnouncement, type PublicCategory } from './homepageData'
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
  const [categories, setCategories] = useState<PublicCategory[]>(() => readCachedSync<PublicCategory[]>('/categories') || [])
  const [categoriesLoading, setCategoriesLoading] = useState(() => !readCachedSync<PublicCategory[]>('/categories'))
  const [activeBookings, setActiveBookings] = useState(0)
  const notifRef = useRef<HTMLDivElement | null>(null)
  const profileRef = useRef<HTMLDivElement | null>(null)
  const token = Boolean(sessionStorage.getItem('bb_access_token'))

  useEffect(() => {
    let live = true
    const refreshCategories = () => {
      if (document.visibilityState !== 'visible') return
      cachedGet<PublicCategory[]>('/categories', undefined, 5 * 60_000).then(({ data }) => {
        if (live) setCategories(data.filter((category) => !category.parentId || data.some((parent) => parent.id === category.parentId)))
      }).catch(() => {})
        .finally(() => { if (live) setCategoriesLoading(false) })
    }
    refreshCategories()
    const timer = window.setInterval(refreshCategories, 5 * 60_000)
    document.addEventListener('visibilitychange', refreshCategories)
    window.addEventListener('focus', refreshCategories)
    return () => {
      live = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshCategories)
      window.removeEventListener('focus', refreshCategories)
    }
  }, [])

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
  const hash = location.hash
  const currentDivision = divisions?.find((item) => item.id === divisionId)
  const activeDivision = currentDivision?.id
    || divisions?.find((item) => item.serviceStatus === 'ACTIVE')?.id
    || (!divisions ? localStorage.getItem('bb_division_id') || '' : '')
  const selectableDivisions = divisions?.filter((item) => item.serviceStatus === 'ACTIVE' || item.id === activeDivision) || []
  const activeDistrict = localStorage.getItem('bb_district_id') || ''
  const activeLocation = activeDistrict || localStorage.getItem('bb_service_location') || activeDivision
  const servicesParams = new URLSearchParams()
  if (activeDivision) servicesParams.set('divisionId', activeDivision)
  if (activeDistrict) servicesParams.set('districtId', activeDistrict)
  const servicesHref = `/services${servicesParams.toString() ? `?${servicesParams.toString()}` : ''}`
  const providersHref = `/providers${activeLocation ? `?locationId=${encodeURIComponent(activeLocation)}` : ''}`
  const parentCategories = categories.filter((category) => !category.parentId)
  const subcategoriesFor = (parentId: string) => categories.filter((category) => category.parentId === parentId)
  const categoryHref = (parentSlug: string, subcategorySlug?: string) => {
    const params = new URLSearchParams()
    if (activeDivision) params.set('divisionId', activeDivision)
    if (activeDistrict) params.set('districtId', activeDistrict)
    params.set('category', parentSlug)
    if (subcategorySlug) params.set('subcategory', subcategorySlug)
    return `/services?${params.toString()}`
  }
  const notifCount = announcements.length + (activeBookings > 0 ? 1 : 0)

  function prefetchServices() {
    prefetchGet('/services/catalog', {
      ...(activeLocation ? { locationId: activeLocation } : {}),
      availableOnly: false,
      sort: 'POPULARITY',
      page: 0,
      size: 12,
    }, 60_000)
    prefetchGet('/categories', undefined, 5 * 60_000)
  }

  function prefetchProviders() {
    prefetchGet('/providers/search', {
      ...(activeLocation ? { locationId: activeLocation } : {}),
      availableOnly: false,
      verifiedOnly: true,
      page: 0,
      size: 12,
    }, 60_000)
  }

  function prefetchHome() {
    prefetchGet('/public/homepage-meta', undefined, 2 * 60_000)
    prefetchGet('/services/catalog', { size: 8, sort: 'POPULARITY' }, 60_000)
  }

  function signOut() {
    sessionStorage.removeItem('bb_access_token')
    setUser(null)
    setActiveBookings(0)
    setProfileOpen(false)
    navigate('/', { replace: true })
  }

  function dashboardPath(role: string) {
    return role === 'CUSTOMER' ? '/customer' : role === 'PROVIDER' ? '/provider' : '/admin'
  }

  return (
    <>
      <header className="bb-header bb-header-tiered">
        {/* Tier 1: White Utility Bar */}
        <div className="bb-header-top">
          <div className="bb-header-inner bb-header-top-inner">
            <Link className="bb-brand" to="/">
              <span className="bb-brand-mark" aria-hidden="true">
                <House size={19} strokeWidth={2.2} />
              </span>
              <span className="bb-brand-text">
                <strong>Basha<span>Bondhu</span></strong>
                <small>{t.brandTagline}</small>
              </span>
            </Link>

            <div className="bb-header-actions">
              {divisions && onChangeDivision && (
                <label className="bb-util-select" title={t.nav.chooseLocation}>
                  <MapPin size={14} />
                  <select
                    aria-label={t.nav.chooseLocation}
                    value={activeDivision}
                    onChange={(e) => onChangeDivision(e.target.value)}
                  >
                    <option value="">{t.nav.allLocations}</option>
                    {selectableDivisions.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                  <ChevronDown size={13} className="bb-loc-chevron" />
                </label>
              )}

              <button type="button" className="bb-util-lang" aria-label={t.nav.langAria} onClick={onToggleLang}>
                <Globe size={14} />
                <span>{lang === 'en' ? 'English' : 'বাংলা'}</span>
                <ChevronDown size={12} />
              </button>

              <div className="bb-dropdown-wrap" ref={notifRef}>
                <button
                  type="button"
                  className="bb-util-icon-btn"
                  aria-label={t.nav.notifications}
                  onClick={() => { setNotifOpen((v) => !v); setProfileOpen(false) }}
                >
                  <Bell size={18} />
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

              {user ? (
                <div className="bb-dropdown-wrap bb-desktop-only" ref={profileRef}>
                  <button
                    type="button"
                    className="bb-util-avatar-btn"
                    aria-label={t.nav.myAccount}
                    onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false) }}
                  >
                    <span className="bb-avatar-sm bb-avatar-navy">{initialsOf(user.fullName)}</span>
                  </button>
                  {profileOpen && (
                    <div className="bb-popover bb-profile-popover" role="menu">
                      <div className="bb-profile-popover-head">
                        <b>{user.fullName}</b>
                        <small>{user.email}</small>
                      </div>
                      <Link to={dashboardPath(user.role)} onClick={() => setProfileOpen(false)}>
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
              ) : (
                <button
                  type="button"
                  className="bb-util-avatar-btn bb-desktop-only"
                  aria-label={t.nav.login}
                  onClick={() => onOpenAuth('login')}
                >
                  <span className="bb-avatar-sm"><UserRound size={15} /></span>
                </button>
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
        </div>

        {/* Tier 2: Deep Navy Primary Navigation Bar */}
        <div className="bb-header-subbar">
          <div className="bb-header-inner bb-header-sub-inner">
            <nav className="bb-subnav" aria-label="Main navigation">
              <Link to="/" className={path === '/' && !hash ? 'is-current' : ''} onMouseEnter={prefetchHome} onFocus={prefetchHome}>{t.nav.home}</Link>
              <div className={`bb-nav-catalog${path.startsWith('/services') ? ' is-current' : ''}`} onMouseEnter={prefetchServices} onFocus={prefetchServices}>
                <Link to={servicesHref} className={path.startsWith('/services') ? 'is-current' : ''} aria-haspopup="true">
                  {t.nav.services}<ChevronDown size={13} aria-hidden="true" />
                </Link>
                <div className="bb-nav-catalog-menu" role="region" aria-label="Browse service categories">
                  <header><strong>{lang === 'bn' ? 'সেবা ক্যাটাগরি দেখুন' : 'Browse service categories'}</strong><span>{categoriesLoading ? '…' : `${parentCategories.length} ${lang === 'bn' ? 'ক্যাটাগরি' : 'categories'}`}</span></header>
                  {categoriesLoading && parentCategories.length === 0 ? <p className="bb-nav-catalog-empty" role="status">{lang === 'bn' ? 'ক্যাটাগরি লোড হচ্ছে…' : 'Loading categories…'}</p> : parentCategories.length ? <div className="bb-nav-catalog-grid">{parentCategories.map((parent) => {
                    const children = subcategoriesFor(parent.id)
                    return <section key={parent.id} className="bb-nav-catalog-group">
                      <Link className="bb-nav-catalog-parent" to={categoryHref(parent.slug)}>{parent.name}<ArrowRight size={12} /></Link>
                      {children.length ? <ul>{children.map((child) => <li key={child.id}><Link to={categoryHref(parent.slug, child.slug)}>{child.name}</Link></li>)}</ul> : <small>{lang === 'bn' ? 'সাব-ক্যাটাগরি নেই' : 'No subcategories yet'}</small>}
                    </section>
                  })}</div> : <p className="bb-nav-catalog-empty">{lang === 'bn' ? 'ক্যাটাগরি লোড হচ্ছে…' : 'Loading categories…'}</p>}
                  <Link className="bb-nav-catalog-all" to={servicesHref}>{lang === 'bn' ? 'সব সেবা দেখুন' : 'View all services'}<ArrowRight size={13} /></Link>
                </div>
              </div>
              <a href="/#how-it-works" className={hash === '#how-it-works' ? 'is-current' : ''}>{t.nav.howItWorks}</a>
              <Link
                to={providersHref}
                className={path.startsWith('/providers') ? 'is-current' : ''}
                onMouseEnter={prefetchProviders}
                onFocus={prefetchProviders}
              >
                {t.nav.professionals}
              </Link>
              <a href="/#become-provider" className={hash === '#become-provider' ? 'is-current' : ''}>{t.nav.becomeProvider}</a>
              <a href="/#why-us" className={hash === '#why-us' ? 'is-current' : ''}>{t.nav.about}</a>
              <a href="/#contact" className={hash === '#contact' ? 'is-current' : ''}>{t.nav.contact}</a>
            </nav>

            <div className="bb-subnav-actions">
              {user ? (
                <Link className="bb-subnav-cta" to={dashboardPath(user.role)}>
                  <LayoutDashboard size={14} />
                  <span>{user.fullName.split(' ')[0]}</span>
                </Link>
              ) : (
                <>
                  <button type="button" className="bb-subnav-login" onClick={() => onOpenAuth('login')}>
                    {t.nav.login}
                  </button>
                  <button type="button" className="bb-subnav-cta" onClick={() => onOpenAuth('register')}>
                    {t.nav.register}
                  </button>
                </>
              )}
            </div>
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
                if (user) navigate(dashboardPath(user.role))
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
              <details className="bb-drawer-catalog"><summary><Wrench size={16} />{t.nav.services}<ChevronDown size={13} /></summary><div><Link to={servicesHref} onClick={() => setMenuOpen(false)}>{lang === 'bn' ? 'সব সেবা' : 'All services'}</Link>{parentCategories.map((parent) => <section key={parent.id}><Link className="bb-drawer-category" to={categoryHref(parent.slug)} onClick={() => setMenuOpen(false)}>{parent.name}</Link>{subcategoriesFor(parent.id).map((child) => <Link key={child.id} to={categoryHref(parent.slug, child.slug)} onClick={() => setMenuOpen(false)}>{child.name}</Link>)}</section>)}</div></details>
              <a href="/#how-it-works" onClick={() => setMenuOpen(false)}><CalendarDays size={16} />{t.nav.howItWorks}</a>
              <Link to={providersHref} onClick={() => setMenuOpen(false)}><UsersRound size={16} />{t.nav.professionals}</Link>
              <a href="/#become-provider" onClick={() => setMenuOpen(false)}><Briefcase size={16} />{t.nav.becomeProvider}</a>
              <a href="/#why-us" onClick={() => setMenuOpen(false)}><Info size={16} />{t.nav.about}</a>
              <a href="/#contact" onClick={() => setMenuOpen(false)}><Headphones size={16} />{t.nav.contact}</a>
            </nav>

            <div className="bb-drawer-controls">
              {divisions && onChangeDivision && (
                <label className="bb-drawer-loc">
                  <MapPin size={14} />
                  <select value={activeDivision} onChange={(e) => onChangeDivision(e.target.value)} aria-label={t.nav.chooseLocation}>
                    <option value="">{t.nav.allLocations}</option>
                    {selectableDivisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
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
                <button type="button" className="bb-btn bb-btn-outline" onClick={() => { setMenuOpen(false); onOpenAuth('login') }}>{t.nav.login}</button>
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
        <Link to={servicesHref} className={path.startsWith('/services') ? 'is-active' : ''}><Search size={18} /><span>{t.mobileNav.services}</span></Link>
        <Link to={providersHref} className={path.startsWith('/providers') ? 'is-active' : ''}><UsersRound size={18} /><span>{t.mobileNav.providers}</span></Link>
        {user ? (
          <Link to={dashboardPath(user.role)}><UserRound size={18} /><span>{t.mobileNav.account}</span></Link>
        ) : (
          <button type="button" onClick={() => onOpenAuth('login')}><UserRound size={18} /><span>{t.mobileNav.account}</span></button>
        )}
      </nav>
    </>
  )
}
