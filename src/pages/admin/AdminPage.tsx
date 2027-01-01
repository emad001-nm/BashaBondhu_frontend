import { lazy, Suspense, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Bell, BriefcaseBusiness, Camera, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Copy, KeyRound, LayoutDashboard, LogOut, Menu, Search, Settings, Shield, ShieldBan, SlidersHorizontal, Trash2, UserPlus, Users, X } from 'lucide-react'
import { api, cachedGet, clearPublicGetCache, messageForError, readCachedSync, readFreshLoginUser, type Account, type AccountInsights, type AccountStatus, type AdminUserCredentialResult, type AuditRecord, type Overview, type Page, type Role } from '../../api'
import { DashboardAppearancePanel, useDashboardPreferences } from '../../DashboardAppearance'
import AdminLoadingScreen from './AdminLoadingScreen'
import AdminGoogleLogin from './AdminGoogleLogin'
import '../../support.css'
import '../../reports.css'
import '../../audit.css'
import '../../system-settings.css'
import '../../access.css'
import './loading-states.css'
import './admin-polish.css'
const ManagerManagementPage = lazy(() => import('./ManagerManagementPage'))
const LocationManagementPage = lazy(() => import('./LocationManagementPage'))
const ServiceManagementPage = lazy(() => import('./ServiceManagementPage'))
const ServiceCategoryManagementPage = lazy(() => import('./ServiceCategoryManagementPage'))
const ServiceAreaManagementPage = lazy(() => import('./ServiceAreaManagementPage'))
const PricingManagementPage = lazy(() => import('./PricingManagementPage'))
const BookingManagementPage = lazy(() => import('./BookingManagementPage'))
const QuotationManagementPage = lazy(() => import('./QuotationManagementPage'))
const PaymentManagementPage = lazy(() => import('./PaymentManagementPage'))
const CommissionManagementPage = lazy(() => import('./CommissionManagementPage'))
const PayoutManagementPage = lazy(() => import('./PayoutManagementPage'))
const RefundManagementPage = lazy(() => import('./RefundManagementPage'))
const ReviewManagementPage = lazy(() => import('./ReviewManagementPage'))
const DisputeManagementPage = lazy(() => import('./DisputeManagementPage'))
const PromotionManagementPage = lazy(() => import('./PromotionManagementPage'))
const WarrantyManagementPage = lazy(() => import('./WarrantyManagementPage'))
const NotificationManagementPage = lazy(() => import('./NotificationManagementPage'))
const SupportManagementPage = lazy(() => import('./SupportManagementPage'))
const ReportsPage = lazy(() => import('./ReportsPage'))
const SystemSettingsPage = lazy(() => import('./SystemSettingsPage'))
const RolePermissionsPage = lazy(() => import('./RolePermissionsPage'))

type SessionUser = { id: string; fullName: string; email: string; phone: string | null; photoUrl: string | null; role: Role; emailVerified: boolean; permissions: string[] }
const adminNavGroups = [
  { label: 'OVERVIEW', items: [{ key: 'overview', label: 'Dashboard', icon: <LayoutDashboard size={18}/> }] },
  { label: 'OPERATIONS', items: [
    { key: 'users', label: 'User management', icon: <Users size={18}/> },
    { key: 'customers', label: 'Customers', icon: <Users size={18}/> },
    { key: 'providers', label: 'Providers', icon: <BriefcaseBusiness size={18}/> },
    { key: 'provider-verification', label: 'Provider verification', icon: <BadgeCheck size={18}/> },
    { key: 'locations', label: 'Locations', icon: <Activity size={18}/> },
    { key: 'categories', label: 'Service categories', icon: <LayoutDashboard size={18}/> },
    { key: 'services', label: 'Service management', icon: <BriefcaseBusiness size={18}/> },
    { key: 'service-areas', label: 'Service areas', icon: <Activity size={18}/> },
    { key: 'pricing', label: 'Pricing management', icon: <BadgeCheck size={18}/> },
    { key: 'bookings', label: 'Bookings', icon: <Clock3 size={18}/> },
    { key: 'quotations', label: 'Quotations', icon: <Activity size={18}/> },
    { key: 'payments', label: 'Payments', icon: <Activity size={18}/> },
    { key: 'commissions', label: 'Commissions', icon: <BadgeCheck size={18}/> },
    { key: 'payouts', label: 'Payouts', icon: <BriefcaseBusiness size={18}/> },
    { key: 'refunds', label: 'Refunds', icon: <ArrowRight size={18}/> },
  ] },
  { label: 'TEAM', items: [
    { key: 'managers', label: 'Managers', icon: <Shield size={18}/> },
    { key: 'regional-operators', label: 'Regional operators', icon: <Activity size={18}/> },
    { key: 'support-team', label: 'Support team', icon: <CircleHelp size={18}/> },
    { key: 'roles-permissions', label: 'Roles & permissions', icon: <Shield size={18}/> },
  ] },
  { label: 'GROWTH', items: [
    { key: 'reviews', label: 'Reviews', icon: <BadgeCheck size={18}/> },
    { key: 'complaints-disputes', label: 'Complaints & disputes', icon: <Shield size={18}/> },
    { key: 'warranty', label: 'Warranty', icon: <BadgeCheck size={18}/> },
    { key: 'promotions', label: 'Coupons & promotions', icon: <Activity size={18}/> },
    { key: 'notifications', label: 'Notifications', icon: <Bell size={18}/> },
    { key: 'support', label: 'Support management', icon: <CircleHelp size={18}/> },
  ] },
  { label: 'ADMIN', items: [
    { key: 'reports', label: 'Reports & analytics', icon: <Activity size={18}/> },
    { key: 'audit', label: 'Audit history', icon: <Shield size={18}/> },
    { key: 'settings', label: 'System settings', icon: <SlidersHorizontal size={18}/> },
    { key: 'profile', label: 'Profile settings', icon: <Users size={18}/> },
  ] },
]

const adminSectionTitles: Record<string, string> = Object.fromEntries(
  adminNavGroups.flatMap(group => group.items.map(item => [item.key, item.label])),
)

function hasSectionPermission(section: string, permissions: string[]) {
  const required: Record<string, string[]> = {
    users:['USER_VIEW','USER_UPDATE'], customers:['CUSTOMER_VIEW'], providers:['PROVIDER_VIEW','PROVIDER_MANAGE'], 'provider-verification':['PROVIDER_VERIFY'],
    locations:['LOCATION_MANAGE'], categories:['SERVICE_VIEW','SERVICE_CREATE','SERVICE_UPDATE'], services:['SERVICE_VIEW','SERVICE_CREATE','SERVICE_UPDATE'], 'service-areas':['SERVICE_AREA_MANAGE'],
    pricing:['PRICE_UPDATE'], bookings:['BOOKING_VIEW','BOOKING_MANAGE'], quotations:['QUOTATION_VIEW','QUOTATION_MANAGE'], payments:['PAYMENT_VIEW','PAYMENT_RECONCILE'], commissions:['COMMISSION_MANAGE'],
    payouts:['PAYOUT_VIEW','PAYOUT_APPROVE'], refunds:['REFUND_VIEW','REFUND_APPROVE'], managers:['USER_UPDATE'], 'regional-operators':['USER_VIEW','USER_UPDATE'], 'support-team':['SUPPORT_MANAGE','USER_VIEW'],
    reviews:['REVIEW_MANAGE'], 'complaints-disputes':['DISPUTE_VIEW','DISPUTE_MANAGE'], warranty:['WARRANTY_MANAGE'],
    promotions:['PROMOTION_MANAGE'], notifications:['NOTIFICATION_MANAGE'], support:['SUPPORT_MANAGE'], reports:['REPORT_VIEW'], audit:['AUDIT_VIEW'],
    settings:['SYSTEM_SETTINGS_MANAGE'], profile:['USER_VIEW','USER_UPDATE'], overview:['REPORT_VIEW'],
  }
  return required[section]?.some(permission=>permissions.includes(permission)) ?? false
}

function useSession() {
  const [user, setUser] = useState<SessionUser | null>(() => readFreshLoginUser<SessionUser>())
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem('bb_access_token')) && !readFreshLoginUser<SessionUser>())
  useEffect(() => {
    if (!sessionStorage.getItem('bb_access_token')) { setLoading(false); return }
    const freshUser = readFreshLoginUser<SessionUser>()
    if (freshUser) { setUser(freshUser); setLoading(false); return }
    api.get<SessionUser>('/auth/me').then(({ data }) => setUser(data)).catch(() => {
      sessionStorage.removeItem('bb_access_token')
    }).finally(() => setLoading(false))
  }, [])
  return { user, setUser, loading }
}

export function App() {
  const session = useSession()
  const navigate = useNavigate()
  const [loggedOut, setLoggedOut] = useState(false)
  const handleLogout = () => {
    sessionStorage.removeItem('bb_access_token')
    sessionStorage.removeItem('bb_login_user_snapshot_v1')
    sessionStorage.removeItem('bb_resume_after_login')
    sessionStorage.removeItem('bb_session_expired_notice')
    clearPublicGetCache()
    setLoggedOut(true)
    session.setUser(null)
    navigate('/', { replace: true })
  }
  return <Routes>
    <Route path="/admin/login" element={<AdminGoogleLogin />} />
    <Route path="/admin/*" element={loggedOut ? <Navigate to="/" replace /> : session.loading ? <ScreenLoading /> : session.user && (session.user.role === 'ADMIN' || session.user.permissions.length > 0) ? <AdminShell user={session.user} onLogout={handleLogout} /> : <Navigate to="/admin/login" replace />} />
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </Routes>
}

function AdminShell({ user, onLogout }: { user: SessionUser; onLogout: () => void }) {
  const location = useLocation()
  const [profileUser,setProfileUser]=useState(user)
  const [menuOpen, setMenuOpen] = useState(false)
  const [settingsOpen,setSettingsOpen]=useState(false)
  const [accountOpen,setAccountOpen]=useState(false)
  const [globalSearchOpen,setGlobalSearchOpen]=useState(false)
  const [globalSearch,setGlobalSearch]=useState('')
  const [collapsedGroups,setCollapsedGroups]=useState<Record<string,boolean>>({})
  const [preferences,setPreferences,preferenceScope,setPreferenceScope]=useDashboardPreferences('ADMIN')
  const active = location.pathname === '/admin' ? 'overview' : location.pathname.split('/')[2] || 'overview'
  const title = adminSectionTitles[active] ?? 'Admin workspace'
  const visibleNavGroups=adminNavGroups.map(group=>({...group,items:group.items.filter(item=>user.role==='ADMIN'||hasSectionPermission(item.key,user.permissions))})).filter(group=>group.items.length>0)
  const firstVisibleSection=visibleNavGroups[0]?.items[0]?.key
  if(user.role!=='ADMIN'&&!hasSectionPermission(active,user.permissions))return firstVisibleSection?<Navigate to={`/admin/${firstVisibleSection}`} replace/>:<main className="page-content"><h1>No admin permissions assigned</h1><p>Ask an administrator to assign a role with the access you need.</p></main>
  const matchingSections=visibleNavGroups.flatMap(group=>group.items).filter(item=>item.label.toLowerCase().includes(globalSearch.trim().toLowerCase()))
  return <div className="admin-app">
    {menuOpen && <button aria-label="Close navigation" className="mobile-scrim" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar ${preferences.sidebar==='navy'?'sidebar-navy':''} ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="brand"><span className="brand-mark">B</span><span>Basha<span>Bondhu</span></span></div>
      <nav className="sidebar-nav-scroll" aria-label="Admin navigation">
        {visibleNavGroups.map(group=><div className="nav-group" key={group.label}>
          <button className="sidebar-label sidebar-group-toggle" aria-expanded={!collapsedGroups[group.label]} onClick={()=>setCollapsedGroups(current=>({...current,[group.label]:!current[group.label]}))}>{group.label}<ChevronDown size={13}/></button>
          {!collapsedGroups[group.label]&&<div className="side-nav">{group.items.map(item=><Link key={item.key} onClick={()=>setMenuOpen(false)} className={active===item.key?'nav-link active':'nav-link'} to={item.key==='overview'?'/admin':`/admin/${item.key}`} aria-current={active===item.key?'page':undefined}>{item.icon}<span>{item.label}</span></Link>)}</div>}
        </div>)}
      </nav>
      <div className="sidebar-bottom"><button className="nav-link logout-link" onClick={onLogout}><LogOut size={18}/><span>Logout</span></button></div>
    </aside>
    <div className="main-area">
      <header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={19}/></button><div className="crumbs"><span>Workspace</span><span className="crumb-slash">/</span><b>{title}</b></div><div className="top-actions"><div className="global-search-wrap"><button className="icon-button" aria-label="Search admin sections" aria-expanded={globalSearchOpen} onClick={()=>{setGlobalSearchOpen(open=>!open);setGlobalSearch('')}}><Search size={18}/></button>{globalSearchOpen&&<div className="global-search-popover"><div className="global-search-input"><Search size={16}/><input autoFocus value={globalSearch} onChange={event=>setGlobalSearch(event.target.value)} placeholder="Search admin sections…" onKeyDown={event=>{if(event.key==='Escape')setGlobalSearchOpen(false)}}/><kbd>ESC</kbd></div><div className="global-search-results">{matchingSections.length?matchingSections.map(item=><Link key={item.key} to={item.key==='overview'?'/admin':`/admin/${item.key}`} onClick={()=>setGlobalSearchOpen(false)}>{item.icon}<span>{item.label}</span><ArrowUpRight size={14}/></Link>):<div className="global-search-empty">No matching admin sections</div>}</div></div>}</div><Link to="/admin/notifications" className="icon-button notification-button" aria-label="Open notifications"><Bell size={18}/><i/></Link><button className="icon-button admin-appearance-shortcut" aria-label="Appearance settings" onClick={()=>setSettingsOpen(true)}><Settings size={18}/></button><div className="top-divider"/><div className="account-menu-wrap"><button className="user-menu user-menu-button" aria-expanded={accountOpen} onClick={()=>setAccountOpen(open=>!open)}><div className="avatar">{profileUser.photoUrl?<img src={profileUser.photoUrl} alt=""/>:initials(profileUser.fullName)}</div><div className="user-menu-copy"><b>{profileUser.fullName}</b><span>{roleLabel(profileUser.role)}</span></div><ChevronDown size={14}/></button>{accountOpen&&<><button className="account-menu-dismiss" aria-label="Close account menu" onClick={()=>setAccountOpen(false)}/><div className="account-dropdown"><div className="account-dropdown-identity"><span>Signed in as</span><b>{profileUser.email}</b></div><Link to="/admin/profile" onClick={()=>setAccountOpen(false)}><Users size={17}/>Profile</Link><button className="account-signout" onClick={onLogout}><LogOut size={17}/>Sign out</button></div></>}</div></div></header>
      <Routes>
        <Route index element={<OverviewPage user={profileUser}/>} />
        <Route path="users" element={<UsersPage currentUserId={profileUser.id} currentUserRole={profileUser.role}/>} />
        <Route path="customers" element={<CustomerManagementPage currentUserId={profileUser.id} currentUserRole={profileUser.role}/>} />
        <Route path="providers" element={<ProviderManagementPage currentUserId={profileUser.id} currentUserRole={profileUser.role}/>} />
        <Route path="provider-verification" element={<ProviderVerificationPage currentUserId={profileUser.id} currentUserRole={profileUser.role}/>} />
        <Route path="locations" element={<Suspense fallback={<ScreenLoading/>}><LocationManagementPage/></Suspense>} />
        <Route path="services" element={<Suspense fallback={<ScreenLoading/>}><ServiceManagementPage/></Suspense>} />
        <Route path="service-areas" element={<Suspense fallback={<ScreenLoading/>}><ServiceAreaManagementPage/></Suspense>} />
        <Route path="pricing" element={<Suspense fallback={<ScreenLoading/>}><PricingManagementPage/></Suspense>} />
        <Route path="bookings" element={<Suspense fallback={<ScreenLoading/>}><BookingManagementPage/></Suspense>} />
        <Route path="quotations" element={<Suspense fallback={<ScreenLoading/>}><QuotationManagementPage/></Suspense>} />
        <Route path="payments" element={<Suspense fallback={<ScreenLoading/>}><PaymentManagementPage/></Suspense>} />
        <Route path="commissions" element={<Suspense fallback={<ScreenLoading/>}><CommissionManagementPage/></Suspense>} />
        <Route path="payouts" element={<Suspense fallback={<ScreenLoading/>}><PayoutManagementPage/></Suspense>} />
        <Route path="refunds" element={<Suspense fallback={<ScreenLoading/>}><RefundManagementPage/></Suspense>} />
        <Route path="reviews" element={<Suspense fallback={<ScreenLoading/>}><ReviewManagementPage/></Suspense>} />
        <Route path="complaints-disputes" element={<Suspense fallback={<ScreenLoading/>}><DisputeManagementPage/></Suspense>} />
        <Route path="promotions" element={<Suspense fallback={<ScreenLoading/>}><PromotionManagementPage/></Suspense>} />
        <Route path="warranty" element={<Suspense fallback={<ScreenLoading/>}><WarrantyManagementPage/></Suspense>} />
        <Route path="notifications" element={<Suspense fallback={<ScreenLoading/>}><NotificationManagementPage/></Suspense>} />
        <Route path="support" element={<Suspense fallback={<ScreenLoading/>}><SupportManagementPage/></Suspense>} />
        <Route path="reports" element={<Suspense fallback={<ScreenLoading/>}><ReportsPage/></Suspense>} />
        <Route path="settings" element={<Suspense fallback={<ScreenLoading/>}><SystemSettingsPage/></Suspense>} />
        <Route path="roles-permissions" element={<Suspense fallback={<ScreenLoading/>}><RolePermissionsPage/></Suspense>} />
        <Route path="categories" element={<Suspense fallback={<ScreenLoading/>}><ServiceCategoryManagementPage/></Suspense>} />
        <Route path="managers" element={<Suspense fallback={<ScreenLoading/>}><ManagerManagementPage/></Suspense>} />
        <Route path="regional-operators" element={<UsersPage initialRole="REGIONAL_OPERATOR" pageTitle="Regional operator management" currentUserId={profileUser.id} currentUserRole={profileUser.role}/>} />
        <Route path="support-team" element={<UsersPage initialRole="SUPPORT_AGENT" pageTitle="Support team management" currentUserId={profileUser.id} currentUserRole={profileUser.role}/>} />
        <Route path="audit" element={<AuditPage/>} />
        <Route path="profile" element={<ProfileSettings user={profileUser} onUpdate={setProfileUser}/>} />
        <Route path=":section" element={<AdminSectionPage/>} />
      </Routes>
      <footer className="footer"><span>© 2026 BashaBondhu</span><span>Admin workspace <i/> System operational</span></footer>
    </div>
    {settingsOpen&&<DashboardAppearancePanel preferences={preferences} onChange={setPreferences} scope={preferenceScope} onScopeChange={setPreferenceScope} onClose={()=>setSettingsOpen(false)}/>}
  </div>
}

function OverviewPage({ user }: { user: SessionUser }) {
  const [data, setData] = useState<Overview | null>(() => readCachedSync<Overview>('/admin/overview'))
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(() => !readCachedSync<Overview>('/admin/overview'))
  const [tab, setTab] = useState<'overview'|'people'|'operations'|'finance'|'platform'>('overview')
  async function load(force = false) {
    if (force || !data) setLoading(true)
    setError('')
    try {
      const response = force
        ? await api.get<Overview>('/admin/overview', { timeout: 20_000 })
        : await cachedGet<Overview>('/admin/overview', undefined, 30_000)
      setData(response.data)
    }
    catch (failure) { if (!data) setError(messageForError(failure)) }
    finally { setLoading(false) }
  }
  useEffect(() => { void load(false) }, [])
  const totalUsers = data ? data.users.customers + data.users.providers + data.users.managers + data.users.regionalOperators + data.users.supportAgents : 0
  const tabs = [{id:'overview',label:'Overview'},{id:'people',label:'People & access'},{id:'operations',label:'Operations'},{id:'finance',label:'Finance'},{id:'platform',label:'Platform'}] as const
  return <main className="page-content">
    <div className="dashboard-welcome"><div><span className="eyebrow">ADMINISTRATION / OVERVIEW</span><h1>Welcome back, {user.fullName.split(' ')[0]}.</h1><p>Your BashaBondhu workspace overview and today’s priorities.</p></div><div className="heading-date"><Clock3 size={15}/>{new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'Asia/Dhaka'}).format(new Date())}</div></div>
    <nav className="dashboard-tabs" aria-label="Dashboard sections">{tabs.map(item=><button key={item.id} className={tab===item.id?'dashboard-tab active':'dashboard-tab'} aria-current={tab===item.id?'page':undefined} onClick={()=>setTab(item.id)}>{item.label}</button>)}</nav>
    {loading ? <OverviewLoading/> : error ? <ErrorState message={error} onRetry={()=>void load(true)}/> : <>
      {(tab==='overview'||tab==='people')&&<>
      <DashboardSection title="User statistics" detail="Accounts by role and verification status">
        <MetricCard label="Total customers" value={data?.users.customers} icon={<Users size={17}/>} tone="navy"/>
        <MetricCard label="Total providers" value={data?.users.providers} icon={<BriefcaseBusiness size={17}/>} tone="teal"/>
        <MetricCard label="Active providers" value={data?.users.activeProviders} icon={<BadgeCheck size={17}/>} tone="green"/>
        <MetricCard label="Pending providers" value={data?.users.pendingProviders} icon={<Clock3 size={17}/>} tone="amber"/>
        <MetricCard label="Suspended providers" value={data?.users.suspendedProviders} icon={<Shield size={17}/>} tone="red"/>
        <MetricCard label="Managers" value={data?.users.managers} icon={<Users size={17}/>} tone="blue"/>
        <MetricCard label="Regional operators" value={data?.users.regionalOperators} icon={<Activity size={17}/>} tone="violet"/>
        <MetricCard label="Support agents" value={data?.users.supportAgents} icon={<CircleHelp size={17}/>} tone="slate"/>
      </DashboardSection>
      </>}
      {(tab==='overview'||tab==='operations')&&<>
      <DashboardSection title="Booking statistics" detail="Current booking lifecycle totals">
        <MetricCard label="Total bookings" value={data?.bookings.total} icon={<BriefcaseBusiness size={17}/>} tone="navy"/>
        <MetricCard label="Pending" value={data?.bookings.pending} icon={<Clock3 size={17}/>} tone="amber"/>
        <MetricCard label="Confirmed" value={data?.bookings.confirmed} icon={<BadgeCheck size={17}/>} tone="green"/>
        <MetricCard label="Active" value={data?.bookings.active} icon={<Activity size={17}/>} tone="blue"/>
        <MetricCard label="Completed" value={data?.bookings.completed} icon={<BadgeCheck size={17}/>} tone="teal"/>
        <MetricCard label="Cancelled" value={data?.bookings.cancelled} icon={<X size={17}/>} tone="slate"/>
        <MetricCard label="Disputed" value={data?.bookings.disputed} icon={<Shield size={17}/>} tone="red"/>
      </DashboardSection>
      </>}
      {(tab==='overview'||tab==='finance')&&<>
      <DashboardSection title="Financial statistics" detail="Values are shown in Bangladeshi taka (BDT)">
        <MetricCard label="Total booking value" value={data?.finances.totalBookingValue} currency icon={<FinanceIcon/>} tone="navy"/>
        <MetricCard label="Completed service value" value={data?.finances.completedServiceValue} currency icon={<BadgeCheck size={17}/>} tone="teal"/>
        <MetricCard label="Platform commission" value={data?.finances.platformCommission} currency icon={<Activity size={17}/>} tone="blue"/>
        <MetricCard label="Provider earnings" value={data?.finances.providerEarnings} currency icon={<BriefcaseBusiness size={17}/>} tone="violet"/>
        <MetricCard label="Total refunds" value={data?.finances.totalRefunds} currency icon={<ArrowRight size={17}/>} tone="red"/>
        <MetricCard label="Pending payouts" value={data?.finances.pendingPayouts} currency icon={<Clock3 size={17}/>} tone="amber"/>
        <MetricCard label="Completed payouts" value={data?.finances.completedPayouts} currency icon={<BadgeCheck size={17}/>} tone="green"/>
      </DashboardSection>
      </>}
      {(tab==='overview'||tab==='platform'||tab==='operations')&&<>
      <DashboardSection title="Platform statistics" detail="Catalogue, service coverage and customer experience">
        <MetricCard label="Active categories" value={data?.platform.activeCategories} icon={<LayoutDashboard size={17}/>} tone="navy"/>
        <MetricCard label="Active services" value={data?.platform.activeServices} icon={<BriefcaseBusiness size={17}/>} tone="teal"/>
        <MetricCard label="Active locations" value={data?.platform.activeLocations} icon={<Activity size={17}/>} tone="blue"/>
        <MetricCard label="Support tickets" value={data?.platform.totalSupportTickets} icon={<CircleHelp size={17}/>} tone="violet"/>
        <MetricCard label="Open disputes" value={data?.platform.openDisputes} icon={<Shield size={17}/>} tone="red"/>
        <MetricCard label="Average rating" value={data?.platform.averageRating} suffix=" / 5" icon={<BadgeCheck size={17}/>} tone="amber"/>
      </DashboardSection>
      </>}
      {(tab==='overview'||tab==='platform')&&<section className="chart-section"><div className="section-heading"><div><h2>Trends and performance</h2><p>Booking, growth, service quality and payment patterns</p></div></div><div className="chart-grid">
        <ChartPanel title="Monthly booking trends" points={data?.charts.monthlyBookings} kind="bookings"/>
        <ChartPanel title="Monthly revenue trends" points={data?.charts.monthlyRevenue} kind="revenue" currency/>
        <ChartPanel title="User registration trends" points={data?.charts.registrations} kind="users"/>
        <ChartPanel title="Service category popularity" points={data?.charts.categoryPopularity} kind="categories"/>
        <ChartPanel title="Division-wise service demand" points={data?.charts.divisionDemand} kind="locations"/>
        <ChartPanel title="Provider performance" points={data?.charts.providerPerformance} kind="providers"/>
        <ChartPanel title="Customer satisfaction" points={data?.charts.customerSatisfaction} kind="ratings"/>
        <ChartPanel title="Payment method distribution" points={data?.charts.paymentMethods} kind="payments"/>
      </div></section>}
      <div className="data-note"><Shield size={16}/><span>{totalUsers.toLocaleString()} user accounts, {data?.bookings.total?.toLocaleString() ?? '0'} bookings, and {data?.platform.activeServices.toLocaleString() ?? '0'} active services fetched live from MongoDB.</span><Link to="/admin/users">Manage users <ArrowRight size={14}/></Link></div>
    </>}
  </main>
}

function OverviewLoading() {
  return <div className="dashboard-loading-skeleton" role="status" aria-live="polite" aria-label="Loading dashboard data">
    <span className="dashboard-loading-label"><i/>Loading your workspace overview</span>
    {[8, 7].map((count, section) => <section className="dashboard-loading-section" key={section}>
      <header><span className="admin-shimmer title"/><span className="admin-shimmer subtitle"/></header>
      <div className="dashboard-loading-metrics">{Array.from({length:count},(_,index)=><article className="admin-shimmer" key={index}><i/><span/><b/></article>)}</div>
    </section>)}
    <section className="dashboard-loading-section chart-loading-section">
      <header><span className="admin-shimmer title"/><span className="admin-shimmer subtitle"/></header>
      <div className="dashboard-loading-charts">{Array.from({length:4},(_,index)=><article className="admin-shimmer" key={index}><i/><span/><b/></article>)}</div>
    </section>
  </div>
}

function DashboardSection({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return <section className="dashboard-section"><div className="dashboard-section-title"><div><h2>{title}</h2><p>{detail}</p></div></div><div className="metric-grid">{children}</div></section>
}
function MetricCard({ label, value, icon, tone, currency = false, suffix = '' }: { label: string; value: number | null | undefined; icon: ReactNode; tone: string; currency?: boolean; suffix?: string }) {
  const unavailable = value === null || value === undefined
  const formatted = unavailable ? '—' : currency ? `৳${value.toLocaleString('en-BD')}` : value.toLocaleString('en-BD')
  return <article className={`metric-card ${unavailable ? 'metric-unavailable' : ''}`}><span className={`metric-icon ${tone}`}>{icon}</span><span className="metric-label">{label}</span><strong className="metric-value">{formatted}{!unavailable && suffix && <small>{suffix}</small>}</strong>{unavailable && <span className="metric-hint">Not connected</span>}</article>
}
function ChartPanel({ title, points, kind, currency = false }: { title: string; points?: { label: string; value: number }[]; kind: string; currency?: boolean }) {
  const maximum = points?.reduce((largest, point) => Math.max(largest, point.value), 0) ?? 0
  return <section className="chart-panel"><div className="chart-panel-head"><div><h3>{title}</h3><p>Platform-wide view</p></div><span className="chart-menu" aria-hidden="true">•••</span></div>{points?.length ? <div className="chart-values">{points.map(point=><div className="chart-value-row" key={point.label}><span>{point.label}</span><div><i style={{width:`${maximum && point.value > 0 ? Math.max(3,point.value/maximum*100) : 0}%`}}/></div><b>{currency ? `৳${point.value.toLocaleString('en-BD')}` : point.value.toLocaleString('en-BD')}</b></div>)}</div> : <div className="chart-empty"><span className={`chart-empty-icon ${kind}`}><Activity size={18}/></span><b>Waiting for {kind} data</b><p>This chart will fill when the related platform records are available.</p></div>}</section>
}
function FinanceIcon(){return <span className="finance-icon">৳</span>}

function AdminSectionPage() {
  const { section = '' } = useParams()
  const title = adminSectionTitles[section] ?? 'Admin workspace'
  const descriptions: Record<string,string> = {
    'provider-verification':'Review identity documents, certificates and provider approval decisions.',
    'roles-permissions':'Manage platform roles, permission assignments and access history.',
    locations:'Maintain the Bangladesh division, district, upazila and area hierarchy.',
    categories:'Configure service categories, subcategories, display order and availability.',
    services:'Manage service descriptions, pricing methods, durations and warranty rules.',
    'service-areas':'Review provider coverage and platform service availability by location.',
    pricing:'Set base pricing, inspection fees, regional adjustments and effective dates.',
    bookings:'Monitor bookings, assignment progress, cancellations and service disputes.',
    quotations:'Review provider quotations, validity and customer decisions.',
    payments:'Review payment transactions and gateway reconciliation status.',
    commissions:'Configure and review platform commission rules.',
    payouts:'Review provider payout requests and finance approvals.',
    refunds:'Review refund evidence, dispute findings and audited gateway outcomes.',
    reviews:'Investigate reported reviews while preserving original rating history.',
    'complaints-disputes':'Assign complaints, review evidence and record dispute outcomes.',
    warranty:'Maintain service warranty policies and review customer claims.',
    promotions:'Configure coupon eligibility, discounts, usage limits and expiry.',
    notifications:'Manage platform messages, templates and delivery status.',
    support:'Assign tickets, manage queues and monitor support resolution.',
    reports:'Explore platform, booking, service and financial reports.',
    settings:'Manage platform defaults, policies and integration settings.',
  }
  return <main className="page-content"><div className="page-heading"><div><span className="eyebrow">ADMIN WORKSPACE</span><h1>{title}</h1><p>{descriptions[section] ?? 'Platform administration workspace.'}</p></div></div><section className="panel module-stage"><div className="module-stage-icon"><Shield size={22}/></div><span className="eyebrow">NEXT IMPLEMENTATION STEP</span><h2>{title} workspace</h2><p>The navigation and page structure are in place. This module needs its dedicated backend API and data workflow before records or actions can appear here.</p><div className="module-stage-footer"><span><i/> No demo records are shown</span><span>UI foundation ready</span></div></section></main>
}

function ProfileSettings({ user, onUpdate }: { user: SessionUser; onUpdate: (user: SessionUser) => void }) {
  const [fullName,setFullName]=useState(user.fullName)
  const [phone,setPhone]=useState(user.phone??'')
  const [selectedFile,setSelectedFile]=useState<File|null>(null)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const [previewUrl,setPreviewUrl]=useState<string|null>(null)
  useEffect(()=>{if(!selectedFile){setPreviewUrl(null);return}const url=URL.createObjectURL(selectedFile);setPreviewUrl(url);return()=>URL.revokeObjectURL(url)},[selectedFile])
  async function saveProfile(event:FormEvent<HTMLFormElement>){event.preventDefault();setSaving(true);setError('');setNotice('');try{const{data:account}=await api.patch<SessionUser>('/auth/me',{fullName:fullName.trim(),phone:phone.trim()||null});onUpdate(account);setFullName(account.fullName);setPhone(account.phone??'');if(selectedFile){const form=new FormData();form.append('file',selectedFile);const{data:withPhoto}=await api.post<SessionUser>('/auth/me/photo',form,{headers:{'Content-Type':'multipart/form-data'}});onUpdate(withPhoto);setSelectedFile(null);setNotice('Profile details and photo saved.')}else{setNotice('Profile details saved.')}}catch(failure){setError(messageForError(failure))}finally{setSaving(false)}}
  function selectPhoto(file:File|undefined){setError('');setNotice('');if(!file){setSelectedFile(null);return}if(!['image/jpeg','image/png','image/webp'].includes(file.type)){setError('Choose a JPG, PNG or WebP image.');return}if(file.size>5*1024*1024){setError('Profile image must be 5 MB or smaller.');return}setSelectedFile(file)}
  return <main className="page-content"><div className="page-heading"><div><span className="eyebrow">ACCOUNT</span><h1>Profile settings</h1><p>Update your account name and profile photo.</p></div></div>{error&&<div className="profile-message error" role="alert">{error}</div>}{notice&&<div className="profile-message success" role="status">{notice}</div>}<section className="panel profile-panel"><div className="profile-avatar">{previewUrl||user.photoUrl?<img src={previewUrl||user.photoUrl||''} alt="Profile preview"/>:initials(user.fullName)}</div><div><span className="eyebrow">{roleLabel(user.role).toUpperCase()}</span><h2>{user.fullName}</h2><p>{user.email}</p><span className="profile-role"><Shield size={14}/> {roleLabel(user.role)}</span></div></section><div className="profile-edit-grid"><form className="panel profile-edit-card" onSubmit={event=>void saveProfile(event)}><h2>Profile information</h2><label>Profile name<input value={fullName} onChange={event=>setFullName(event.target.value)} required minLength={2} maxLength={160}/></label><label>Phone number<input type="tel" value={phone} onChange={event=>setPhone(event.target.value)} pattern="[+]?[0-9]{8,15}" maxLength={16} placeholder="Optional phone number"/></label><button className="button button-primary" disabled={saving}>{saving?'Saving…':selectedFile?'Save profile and photo':'Save profile'}</button></form><section className="panel profile-edit-card"><h2>Profile photo</h2><p>Use a JPG, PNG or WebP image up to 5 MB. Images are optimized and delivered through Cloudinary CDN. Choose an image, then use Save profile to store it permanently.</p><label className="profile-upload-control"><Camera size={16}/><span>{selectedFile?selectedFile.name:'Choose image'}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>selectPhoto(event.target.files?.[0])}/></label></section></div></main>
}
function UsersPage({ initialRole = '', initialStatus = '', pageTitle = 'User management', apiBase = '/admin/users', providerMode = false, verificationMode = false, currentUserId = '', currentUserRole = 'ADMIN' }: { initialRole?: string; initialStatus?: string; pageTitle?: string; apiBase?: string; providerMode?: boolean; verificationMode?: boolean; currentUserId?: string; currentUserRole?: Role }) {
  const [pageData, setPageData] = useState<Page<Account> | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState('')
  const [role, setRole] = useState(initialRole)
  const [status, setStatus] = useState(initialStatus)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Account | null>(null)
  const [viewing, setViewing] = useState<Account | null>(null)
  const [deleting, setDeleting] = useState<Account | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [credentialResult, setCredentialResult] = useState<AdminUserCredentialResult | null>(null)
  const [busyId, setBusyId] = useState('')
  const [saveError, setSaveError] = useState('')
  const [toast, setToast] = useState('')
  const isAdminActor = currentUserRole === 'ADMIN'
  const showAddAdmin = !providerMode && !verificationMode && isAdminActor
  function showToast(text: string) {
    setToast(text)
    window.setTimeout(() => setToast(''), 4200)
  }
  async function load(nextPage = page) {
    setLoading(true); setError('')
    try { const { data } = await api.get<Page<Account>>(apiBase, { params: { q: query || undefined, role: providerMode||verificationMode ? undefined : role || undefined, status: status || undefined, page: nextPage, size: 20 } }); setPageData(data) }
    catch (failure) { setError(messageForError(failure)) }
    finally { setLoading(false) }
  }
  useEffect(() => { void load(page) }, [query, role, status, page, apiBase, providerMode, verificationMode])
  useEffect(() => { setRole(initialRole); setStatus(initialStatus); setPage(0) }, [initialRole, initialStatus])
  function search(event: FormEvent) { event.preventDefault(); setPage(0); setQuery(searchInput.trim()) }
  async function changeAccess(nextRole: Role, nextStatus: AccountStatus, reason: string) {
    if (!selected) return
    const trimmedReason = reason.trim()
    setBusyId(selected.id)
    setSaveError('')
    try {
      if(providerMode) await api.patch(`/admin/providers/${selected.id}/status`, { status: nextStatus, reason: trimmedReason })
      else if(verificationMode) await api.patch(`/admin/provider-verification/${selected.id}/decision`, { decision: nextStatus==='ACTIVE'?'APPROVE':nextStatus==='INACTIVE'?'REJECT':'SUSPEND', reason: trimmedReason })
      else await api.patch(`/admin/users/${selected.id}/access`, { role: nextRole, status: nextStatus, reason: trimmedReason })
      setSelected(null); showToast(verificationMode?'Provider verification decision saved.':providerMode?'Provider status updated.':'Account role and access updated.'); await load(page)
    }
    catch (failure) { setSaveError(messageForError(failure)) }
    finally { setBusyId('') }
  }
  async function securityAction(action: 'reset-password' | 'block' | 'unblock' | 'delete', reason: string) {
    if (!selected) return
    const trimmedReason = reason.trim()
    setBusyId(selected.id)
    setSaveError('')
    try {
      if (action === 'reset-password') {
        const { data } = await api.post<AdminUserCredentialResult>(`/admin/users/${selected.id}/reset-password`, { reason: trimmedReason })
        setSelected(null)
        if (data.emailSent) showToast(data.message)
        else setCredentialResult(data)
      } else if (action === 'block') {
        await api.post(`/admin/users/${selected.id}/block`, { reason: trimmedReason })
        setSelected(null); showToast('Account blocked and signed out.')
      } else if (action === 'unblock') {
        await api.post(`/admin/users/${selected.id}/unblock`, { reason: trimmedReason })
        setSelected(null); showToast('Account unblocked and restored to Active.')
      } else {
        await api.delete(`/admin/users/${selected.id}`, { params: { reason: trimmedReason } })
        setSelected(null); showToast('Account permanently deleted from database.')
      }
      await load(page)
    } catch (failure) {
      setSaveError(messageForError(failure))
    } finally {
      setBusyId('')
    }
  }
  async function confirmPermanentDelete(target: Account, reason: string) {
    setBusyId(target.id)
    setDeleteError('')
    try {
      await api.delete(`/admin/users/${target.id}`, { params: { reason: reason.trim() || 'Permanently deleted by administrator' } })
      setDeleting(null)
      showToast(`${target.fullName} permanently deleted from database.`)
      await load(page)
    } catch (failure) {
      setDeleteError(messageForError(failure))
    } finally {
      setBusyId('')
    }
  }
  const total = pageData?.totalElements ?? 0
  return <main className="page-content">
    <div className="page-heading"><div><span className="eyebrow">PEOPLE & ACCESS</span><h1>{pageTitle}</h1><p>{verificationMode?'Review pending provider applications, documents and verification decisions.':providerMode?'Review provider profiles, account activity and access restrictions.':initialRole==='CUSTOMER'?'Review customer accounts, account history and access restrictions.':'Review accounts and manage platform access with a clear audit trail.'}</p></div><div className="heading-actions"><span className="total-chip"><Users size={16}/>{total.toLocaleString()} {providerMode||verificationMode?'providers':initialRole==='CUSTOMER'?'customers':'accounts'}</span>{showAddAdmin && <button type="button" className="button button-primary" onClick={() => setAddOpen(true)}><UserPlus size={15}/>Add {initialRole === 'REGIONAL_OPERATOR' ? 'operator' : initialRole === 'SUPPORT_AGENT' ? 'agent' : 'admin'}</button>}</div></div>
    <section className="panel users-panel">
      <div className="users-toolbar"><form className="search-form" onSubmit={search}><Search size={17}/><input aria-label={`Search ${providerMode||verificationMode?'providers':'users'}`} value={searchInput} onChange={e=>setSearchInput(e.target.value)} placeholder="Search name, email, phone or ID"/><button type="submit">Search</button></form><div className="filters">{!providerMode&&!verificationMode&&<label><span className="sr-only">Filter by role</span><select value={role} onChange={e=>{setRole(e.target.value);setPage(0)}}><option value="">All roles</option><option value="CUSTOMER">Customer</option><option value="PROVIDER">Provider</option><option value="SERVICE_MANAGER">Service manager</option><option value="REGIONAL_OPERATOR">Regional operator</option><option value="SUPPORT_AGENT">Support agent</option><option value="ADMIN">Admin</option></select></label>}<label><span className="sr-only">Filter by status</span><select value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="SUSPENDED">Suspended</option><option value="PENDING_VERIFICATION">Pending verification</option><option value="DELETED">Deleted</option></select></label></div></div>
      {error ? <ErrorState message={error} onRetry={()=>void load(page)}/> : <div className="table-wrap"><table className="users-table"><thead><tr><th>USER</th><th>ROLE</th><th>STATUS</th><th>EMAIL CHECK</th><th>JOINED</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
        {loading ? Array.from({length:5},(_,i)=><tr key={i} className="loading-row"><td><span/><span/></td><td><span/></td><td><span/></td><td><span/></td><td><span/></td><td/></tr>) : pageData?.content.map(account=>{
          const isSelf = Boolean(currentUserId) && account.id === currentUserId
          const isDeleted = account.status === 'DELETED'
          const canPermanentDelete = isAdminActor && !verificationMode && !isSelf
          const manageDisabled = isDeleted || isSelf || (account.role === 'ADMIN' && !isAdminActor)
          return <tr key={account.id} className={`user-row${isDeleted ? ' is-deleted' : ''}`}><td className="user-main-cell"><div className="account-cell"><div className={`table-avatar avatar-${account.role.toLowerCase()}`}>{initials(account.fullName)}</div><div><b>{account.fullName}{isSelf ? ' (You)' : ''}</b><small>{account.email}</small>{account.phone && <small>{account.phone}</small>}</div></div></td><td className="user-role-cell"><span className="mobile-cell-label">Role</span><span className="role-pill">{roleLabel(account.role)}</span></td><td className="user-status-cell"><span className="mobile-cell-label">Status</span><StatusPill status={account.status}/></td><td className="user-verify-cell"><span className="mobile-cell-label">Email</span><span className={account.emailVerified?'verified-text':'unverified-text'}><i/>{account.emailVerified?'Verified':'Unverified'}</span></td><td className="user-date-cell date-cell"><span className="mobile-cell-label">Joined</span>{formatDate(account.createdAt)}</td><td className="user-action-cell"><button className="row-action view-action" onClick={()=>setViewing(account)} aria-label={`${verificationMode?'Review':'View'} ${account.fullName}`}>{verificationMode?'Review':'View'}</button>{isDeleted && canPermanentDelete ? <button className="row-action danger-action" onClick={()=>{setDeleteError('');setDeleting(account)}} aria-label={`Permanently delete ${account.fullName}`}><Trash2 size={13}/>Delete</button> : <button className="row-action" disabled={manageDisabled} title={isSelf ? 'You cannot modify your own account here' : undefined} onClick={()=>{setSaveError('');setSelected(account)}} aria-label={`${verificationMode?'Decide verification for':'Manage'} ${account.fullName}`}>{verificationMode?'Decide':'Manage'} <ArrowDown size={13}/></button>}</td></tr>
        })}
        {!loading && pageData?.content.length===0 && <tr className="empty-row"><td colSpan={6}><div className="empty-state"><div className="empty-icon"><Search size={20}/></div><b>No users found</b><p>Try a different search term or clear the filters.</p><button className="button button-quiet" onClick={()=>{setSearchInput('');setQuery('');setRole('');setStatus('')}}>Clear filters</button></div></td></tr>}
      </tbody></table></div>}
      {pageData && !error && <div className="table-footer"><span>Showing {total===0?0:pageData.number*pageData.size+1}–{Math.min((pageData.number+1)*pageData.size,total)} of {total.toLocaleString()} users</span><div className="pagination"><button disabled={pageData.first||loading} aria-label="Previous page" onClick={()=>setPage(p=>Math.max(0,p-1))}><ChevronLeft size={17}/></button><span>Page {pageData.totalPages===0?0:pageData.number+1} of {pageData.totalPages}</span><button disabled={pageData.last||loading} aria-label="Next page" onClick={()=>setPage(p=>p+1)}><ChevronRight size={17}/></button></div></div>}
    </section>
    <div className="table-footnote"><Shield size={15}/> Administrator account changes are recorded in <Link to="/admin/audit">Audit history <ArrowRight size={13}/></Link></div>
    {selected && <AccessDialog account={selected} busy={busyId===selected.id} error={saveError} allowRoleChange={!providerMode&&!verificationMode} allowAdminActions={isAdminActor&&!verificationMode} verificationMode={verificationMode} onClose={()=>{setSelected(null);setSaveError('')}} onSave={changeAccess} onSecurityAction={securityAction}/>}
    {deleting && <PermanentDeleteDialog account={deleting} busy={busyId===deleting.id} error={deleteError} onClose={()=>{setDeleting(null);setDeleteError('')}} onConfirm={reason=>void confirmPermanentDelete(deleting,reason)}/>}
    {viewing && <UserProfileDialog account={viewing} resourceBase={providerMode||verificationMode?'/admin/providers':'/admin/users'} verificationMode={verificationMode} currentUserId={currentUserId} currentUserRole={currentUserRole} onClose={()=>setViewing(null)} onManage={()=>{setSaveError('');setSelected(viewing);setViewing(null)}}/>}
    {addOpen && <AddUserDialog defaultRole={(initialRole || 'ADMIN') as Role} onClose={() => setAddOpen(false)} onCreated={result => {
      setAddOpen(false)
      void load(0)
      setPage(0)
      if (result.emailSent) showToast(result.message)
      else setCredentialResult(result)
    }}/>}
    {credentialResult && <CredentialResultDialog result={credentialResult} onClose={() => setCredentialResult(null)}/>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </main>
}

function CustomerManagementPage({ currentUserId = '', currentUserRole = 'ADMIN' }: { currentUserId?: string; currentUserRole?: Role }) {
  return <UsersPage initialRole="CUSTOMER" pageTitle="Customer management" currentUserId={currentUserId} currentUserRole={currentUserRole}/>
}

function ProviderManagementPage({ currentUserId = '', currentUserRole = 'ADMIN' }: { currentUserId?: string; currentUserRole?: Role }) {
  return <UsersPage initialRole="PROVIDER" pageTitle="Provider management" apiBase="/admin/providers" providerMode currentUserId={currentUserId} currentUserRole={currentUserRole}/>
}

function ProviderVerificationPage({ currentUserId = '', currentUserRole = 'ADMIN' }: { currentUserId?: string; currentUserRole?: Role }) {
  return <UsersPage initialRole="PROVIDER" initialStatus="PENDING_VERIFICATION" pageTitle="Provider verification" apiBase="/admin/providers" verificationMode currentUserId={currentUserId} currentUserRole={currentUserRole}/>
}

function AddUserDialog({ defaultRole = 'ADMIN', onClose, onCreated }: { defaultRole?: Role; onClose: () => void; onCreated: (result: AdminUserCredentialResult) => void }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<Role>(defaultRole)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const cleanName = fullName.trim()
    const cleanEmail = email.trim()
    const cleanPhone = phone.trim()
    if (cleanName.length < 2) { setError('Enter the full name (at least 2 characters).'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) { setError('Enter a valid email address.'); return }
    if (cleanPhone && !/^\+?[0-9]{8,15}$/.test(cleanPhone)) { setError('Phone must be 8–15 digits with an optional + prefix.'); return }
    setBusy(true)
    try {
      const { data } = await api.post<AdminUserCredentialResult>('/admin/users', {
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone || null,
        role,
      })
      onCreated(data)
    } catch (failure) {
      setError(messageForError(failure))
    } finally {
      setBusy(false)
    }
  }

  return <div className="modal-backdrop" onMouseDown={e => { if (!busy && e.target === e.currentTarget) onClose() }}>
    <section className="status-dialog" role="dialog" aria-modal="true" aria-labelledby="add-user-title">
      <div className="dialog-top"><div className="dialog-icon"><UserPlus size={18}/></div><button className="icon-button" onClick={onClose} disabled={busy} aria-label="Close"><X size={18}/></button></div>
      <h2 id="add-user-title">Add {role === 'ADMIN' ? 'admin' : 'user'} account</h2>
      <p>Enter the name and Gmail address. A strong random password will be generated automatically and emailed to them.</p>
      <form onSubmit={event => void submit(event)} noValidate>
        <label className="dialog-label">Full name <span className="required-mark" aria-hidden="true">*</span><input value={fullName} onChange={e => setFullName(e.target.value)} maxLength={160} placeholder="e.g. Tanvir Ahmed" required/></label>
        <label className="dialog-label">Email address (Gmail) <span className="required-mark" aria-hidden="true">*</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} placeholder="name@gmail.com" required/></label>
        <label className="dialog-label">Phone number <small style={{ fontWeight: 400, opacity: 0.7 }}>(optional)</small><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={16} placeholder="01XXXXXXXXX"/></label>
        <label className="dialog-label">Account role<select value={role} onChange={e => setRole(e.target.value as Role)}>
          <option value="ADMIN">Admin</option>
          <option value="SERVICE_MANAGER">Service manager</option>
          <option value="REGIONAL_OPERATOR">Regional operator</option>
          <option value="SUPPORT_AGENT">Support agent</option>
          <option value="PROVIDER">Provider</option>
          <option value="CUSTOMER">Customer</option>
        </select></label>
        <p className="retention-note"><KeyRound size={13}/><span>Password is auto-generated (16 characters), BCrypt-hashed in MongoDB, and sent via your configured Apps Script Gmail relay.</span></p>
        {error && <p className="dialog-error" role="alert">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="button button-quiet" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Creating & emailing…' : 'Create & send email'}</button>
        </div>
      </form>
    </section>
  </div>
}

function CredentialResultDialog({ result, onClose }: { result: AdminUserCredentialResult; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  async function copyPassword() {
    if (!result.temporaryPassword) return
    try {
      await navigator.clipboard.writeText(result.temporaryPassword)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard may be blocked */ }
  }
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <section className="status-dialog" role="dialog" aria-modal="true" aria-labelledby="cred-result-title">
      <div className="dialog-top"><div className="dialog-icon"><KeyRound size={18}/></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18}/></button></div>
      <h2 id="cred-result-title">Save temporary password</h2>
      <p>{result.message}</p>
      <div className="credential-result-box">
        <div><span>Name</span><b>{result.user.fullName}</b></div>
        <div><span>Email</span><code>{result.user.email}</code></div>
        {result.temporaryPassword && <div><span>Temporary password</span><div className="credential-pwd-row"><code>{result.temporaryPassword}</code><button type="button" className="button button-quiet" onClick={() => void copyPassword()}>{copied ? <><Check size={14}/>Copied</> : <><Copy size={14}/>Copy</>}</button></div></div>}
      </div>
      <p className="retention-note"><Shield size={13}/><span>This temporary password is shown only once. Update &amp; redeploy <code>apps-script-otp.gs</code> in Google Apps Script to enable automatic Gmail delivery.</span></p>
      <div className="dialog-actions"><button type="button" className="button button-primary" onClick={onClose}>Done</button></div>
    </section>
  </div>
}

function PermanentDeleteDialog({ account, busy, error, onClose, onConfirm }: { account: Account; busy: boolean; error: string; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('')
  return <div className="modal-backdrop" onMouseDown={e => { if (!busy && e.target === e.currentTarget) onClose() }}>
    <section className="status-dialog delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-user-title">
      <div className="dialog-top"><div className="dialog-icon is-danger"><Trash2 size={18}/></div><button className="icon-button" onClick={onClose} disabled={busy} aria-label="Close"><X size={18}/></button></div>
      <h2 id="delete-user-title">Permanently delete account?</h2>
      <p>This action removes the account permanently from MongoDB and cannot be undone. An entry stays in audit history for security tracking.</p>
      <div className="delete-target-card">
        <div className={`table-avatar avatar-${account.role.toLowerCase()}`}>{initials(account.fullName)}</div>
        <div><b>{account.fullName}</b><span>{account.email}</span></div>
        <span className="role-pill">{roleLabel(account.role)}</span>
      </div>
      <label className="dialog-label">Reason for audit log <small style={{ fontWeight: 400, opacity: 0.7 }}>(optional)</small><textarea rows={2} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Duplicate test account or user removal request"/></label>
      {error && <p className="dialog-error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button type="button" className="button button-quiet" onClick={onClose} disabled={busy}>Cancel</button>
        <button type="button" className="button button-danger-solid" disabled={busy} onClick={() => onConfirm(reason)}><Trash2 size={14}/>{busy ? 'Deleting…' : 'Delete permanently'}</button>
      </div>
    </section>
  </div>
}

function AccessDialog({ account, busy, error = '', allowRoleChange, allowAdminActions = false, verificationMode=false, onClose, onSave, onSecurityAction }: { account: Account; busy: boolean; error?: string; allowRoleChange:boolean; allowAdminActions?:boolean; verificationMode?:boolean; onClose:()=>void; onSave:(role:Role,status:AccountStatus,reason:string)=>Promise<void>; onSecurityAction:(action:'reset-password'|'block'|'unblock'|'delete',reason:string)=>Promise<void> }) {
  const [role,setRole]=useState<Role>(account.role)
  const [status,setStatus]=useState<AccountStatus>(account.status)
  const [reason,setReason]=useState('')
  const [localError,setLocalError]=useState('')
  const [confirmDelete,setConfirmDelete]=useState(false)
  const changed=(allowRoleChange&&role!==account.role)||status!==account.status
  const hasReason=reason.trim().length>0
  const hint=!changed&&!hasReason
    ? (allowRoleChange?'Change role or status and enter a reason to save.':'Change status and enter a reason to save.')
    : !changed
      ? (allowRoleChange?'Select a different role or status to save, or use a quick action below.':'Select a different status to save.')
      : !hasReason
        ? 'Enter a brief reason (required for audit history) to enable Save.'
        : ''
  function triggerAction(action:'reset-password'|'block'|'unblock'|'delete'){
    setLocalError('')
    if(!hasReason){
      setLocalError('Enter a brief reason above before running this action.')
      return
    }
    if(action==='delete' && !confirmDelete){
      setConfirmDelete(true)
      return
    }
    setConfirmDelete(false)
    void onSecurityAction(action,reason)
  }
  const shownError=error||localError
  return <div className="modal-backdrop" onMouseDown={e=>{if(!busy&&e.target===e.currentTarget)onClose()}}><section className="status-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="dialog-top"><div className="dialog-icon"><Shield size={18}/></div><button className="icon-button" onClick={onClose} disabled={busy} aria-label="Close"><X size={18}/></button></div><h2 id="dialog-title">{verificationMode?'Provider verification decision':allowRoleChange?'Manage account access':'Manage provider status'}</h2><p>{verificationMode?'Approve, reject or suspend the verification for':'Update role, reset password, block or permanently delete'} <b>{account.fullName}</b>. {verificationMode?'A reason is required and recorded in verification history.':'Every change is recorded in the admin audit history.'}</p>{allowRoleChange&&<label className="dialog-label">Account role<select value={role} onChange={e=>setRole(e.target.value as Role)}><option value="CUSTOMER">Customer</option><option value="PROVIDER">Provider</option><option value="SERVICE_MANAGER">Service manager</option><option value="REGIONAL_OPERATOR">Regional operator</option><option value="SUPPORT_AGENT">Support agent</option>{allowAdminActions&&<option value="ADMIN">Admin</option>}</select></label>}<label className="dialog-label">{verificationMode?'Decision':'Account status'}<select value={status} onChange={e=>setStatus(e.target.value as AccountStatus)}><option value="ACTIVE">{verificationMode?'Approve provider':'Active'}</option><option value="INACTIVE">{verificationMode?'Reject application':'Inactive'}</option><option value="SUSPENDED">{verificationMode?'Suspend verification':'Suspended'}</option>{!verificationMode&&<option value="PENDING_VERIFICATION">Pending verification</option>}{verificationMode&&account.status==='PENDING_VERIFICATION'&&<option value="PENDING_VERIFICATION" disabled>Pending verification</option>}</select></label><label className="dialog-label">{verificationMode&&status==='INACTIVE'?'Rejection reason':'Reason'} <span className="required-mark" aria-hidden="true">*</span><textarea rows={3} maxLength={500} required aria-required="true" value={reason} onChange={e=>{setReason(e.target.value);setLocalError('')}} placeholder={verificationMode&&status==='INACTIVE'?'Explain why this application is being rejected':'Add a brief reason for the audit record (required)'}/></label>{allowAdminActions&&<div className="quick-security-actions"><span className="quick-security-label">Security actions</span><div className="quick-security-buttons"><button type="button" className="button button-quiet" disabled={busy} onClick={()=>triggerAction('reset-password')}><KeyRound size={14}/>Reset password</button>{account.status==='SUSPENDED'?<button type="button" className="button button-quiet" disabled={busy} onClick={()=>triggerAction('unblock')}><Shield size={14}/>Unblock</button>:<button type="button" className="button button-warn" disabled={busy} onClick={()=>triggerAction('block')}><ShieldBan size={14}/>Block</button>}<button type="button" className={confirmDelete?'button button-danger-solid':'button button-danger'} disabled={busy} onClick={()=>triggerAction('delete')}><Trash2 size={14}/>{confirmDelete?'Confirm delete':'Delete'}</button></div>{confirmDelete&&<small className="delete-confirm-note">Click Confirm delete again to permanently remove {account.email} from MongoDB. This cannot be undone.</small>}</div>}{!verificationMode&&<p className="retention-note"><Shield size={13}/><span>Deleting permanently removes the user from MongoDB while keeping an audit record of the action.</span></p>}{shownError&&<p className="dialog-error" role="alert">{shownError}</p>}{hint&&!confirmDelete&&<p className="dialog-hint" role="status">{hint}</p>}<div className="dialog-actions"><button className="button button-quiet" onClick={onClose} disabled={busy}>Cancel</button><button className="button button-primary" disabled={busy||!changed||!hasReason} onClick={()=>void onSave(role,status,reason)}>{busy?'Saving…':verificationMode&&status==='ACTIVE'?'Approve provider':verificationMode&&status==='INACTIVE'?'Reject application':verificationMode?'Suspend verification':'Save changes'}</button></div></section></div>
}

function UserProfileDialog({ account, resourceBase = '/admin/users', verificationMode = false, currentUserId = '', currentUserRole = 'ADMIN', onClose, onManage }: { account: Account; resourceBase?:string; verificationMode?:boolean; currentUserId?:string; currentUserRole?:Role; onClose:()=>void; onManage:()=>void }) {
  const [profile,setProfile]=useState(account)
  const [history,setHistory]=useState<AuditRecord[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [insights,setInsights]=useState<AccountInsights|null>(null)
  const [insightsLoading,setInsightsLoading]=useState(false)
  const [insightsError,setInsightsError]=useState('')
  const [documents,setDocuments]=useState<{id:string;providerId:string;documentType:string;filename:string;contentType:string;uploadedAt:string}[]>([])
  const [documentsError,setDocumentsError]=useState('')
  const [requestOpen,setRequestOpen]=useState(false)
  const [requestReason,setRequestReason]=useState('')
  const [requestBusy,setRequestBusy]=useState(false)
  const [requestMessage,setRequestMessage]=useState('')
  useEffect(()=>{
    let active=true
    Promise.all([
      api.get<Account>(`${resourceBase}/${account.id}`),
      api.get<Page<AuditRecord>>(`${resourceBase}/${account.id}/history`,{params:{page:0,size:10}}),
    ]).then(([userResponse,historyResponse])=>{
      if(!active)return
      setProfile(userResponse.data)
      setHistory(historyResponse.data.content)
    }).catch(failure=>{if(active)setError(messageForError(failure))}).finally(()=>{if(active)setLoading(false)})
    return ()=>{active=false}
  },[account.id,resourceBase])
  useEffect(()=>{
    if(account.role!=='CUSTOMER'&&account.role!=='PROVIDER')return
    let active=true
    setInsightsLoading(true);setInsightsError('')
    const insightsUrl=resourceBase==='/admin/providers'?`/admin/providers/${account.id}/insights`:`/admin/users/${account.id}/insights`
    api.get<AccountInsights>(insightsUrl).then(response=>{if(active)setInsights(response.data)})
      .catch(failure=>{if(active)setInsightsError(messageForError(failure))})
      .finally(()=>{if(active)setInsightsLoading(false)})
    return ()=>{active=false}
  },[account.id,account.role,resourceBase])
  useEffect(()=>{
    if(!verificationMode)return
    api.get<typeof documents>(`/admin/provider-verification/${account.id}/documents`).then(response=>setDocuments(response.data)).catch(failure=>setDocumentsError(messageForError(failure)))
  },[account.id,verificationMode])
  async function previewDocument(id:string){
    const previewWindow=window.open('about:blank','_blank')
    try{const {data}=await api.get<Blob>(`/admin/provider-verification/documents/${id}/preview`,{responseType:'blob'});const url=URL.createObjectURL(data);if(previewWindow)previewWindow.location.href=url;window.setTimeout(()=>URL.revokeObjectURL(url),60_000)}
    catch(failure){previewWindow?.close();setDocumentsError(messageForError(failure))}
  }
  async function requestDocuments(){
    setRequestBusy(true);setRequestMessage('')
    try{await api.post(`/admin/provider-verification/${account.id}/request-documents`,{reason:requestReason});setRequestMessage('Request recorded in verification history. Provider notification delivery is not connected yet.');setRequestOpen(false);setRequestReason('')}
    catch(failure){setRequestMessage(messageForError(failure))}finally{setRequestBusy(false)}
  }
  const readableStatus=(value:string)=>value.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())
  return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
    <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <div className="dialog-top"><div><span className="eyebrow">ACCOUNT PROFILE</span><h2 id="profile-title">User details</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18}/></button></div>
      <div className="profile-summary"><div className={`profile-avatar avatar-${profile.role.toLowerCase()}`}>{initials(profile.fullName)}</div><div className="profile-summary-copy"><b>{profile.fullName}</b><span>{profile.email}</span><div><span className="role-pill">{roleLabel(profile.role)}</span><StatusPill status={profile.status}/></div></div></div>
      <div className="profile-detail-grid"><div><span>Account ID</span><code>{profile.id}</code></div><div><span>Phone</span><b>{profile.phone||'Not provided'}</b></div><div><span>Email verification</span><b>{profile.emailVerified?'Verified':'Not verified'}</b></div><div><span>Joined</span><b>{formatDate(profile.createdAt)}</b></div></div>
      <div className="profile-history-head"><div><h3>Account history</h3><p>Status and admin actions for this account</p></div><span className="audit-readonly"><Shield size={14}/> Read only</span></div>
      <div className="profile-history-list">{loading?<div className="history-loading"><span className="spinner"/>Loading account history…</div>:error?<div className="history-error">{error}</div>:history.length?history.map(entry=><div className="history-entry" key={entry.id}><span className="history-entry-icon"><Activity size={14}/></span><div><b>{entry.actionType.replaceAll('_',' ').toLowerCase()}</b><p>{entry.previousValue||'—'} <ArrowRight size={12}/> {entry.newValue||'—'}</p><small>{formatDate(entry.occurredAt)} · admin {entry.actorId.slice(0,8)}</small></div></div>):<div className="history-empty">No admin actions recorded for this account yet.</div>}</div>
      {profile.role==='CUSTOMER'&&<section className="customer-records"><h3>Customer activity</h3>
        {insightsLoading?<div className="history-loading"><span className="spinner"/>Loading customer records…</div>:insightsError?<div className="history-error">{insightsError}</div>:insights?<>
          <div className="insight-kpi-row">
            <div><span>Bookings</span><b>{insights.bookingStats.total}</b><small>{insights.bookingStats.completed} completed · {insights.bookingStats.cancelled} cancelled</small></div>
            <div><span>Total spend</span><b>৳{Number(insights.bookingStats.totalValue||0).toLocaleString('en-BD')}</b><small>{insights.bookingStats.active} active · {insights.bookingStats.disputed} disputed</small></div>
            <div><span>Complaints</span><b>{insights.complaintStats.total}</b><small>{insights.complaintStats.open} open · {insights.complaintStats.resolved} resolved</small></div>
          </div>
          <div className="insight-block"><b>Suspicious activity review</b>
            {insights.suspiciousSignals.length?<ul className="insight-signal-list">{insights.suspiciousSignals.map((signal,idx)=><li key={idx}>{signal}</li>)}</ul>:<span className="insight-clean">No risk signals detected from bookings, disputes or audit logs.</span>}
          </div>
          <div className="insight-block"><b>Booking history</b>
            {insights.recentBookings.length?<div className="insight-list">{insights.recentBookings.map(b=><div className="insight-row" key={b.id}><div><strong>{b.serviceName}</strong><small>{b.reference}{b.scheduledAt?` · ${formatDate(b.scheduledAt)}`:''}</small></div><div className="insight-row-end"><span className="insight-badge">{readableStatus(b.status)}</span>{b.value!==null&&<b>৳{Number(b.value).toLocaleString('en-BD')}</b>}</div></div>)}</div>:<span className="insight-empty">No bookings recorded for this customer yet.</span>}
          </div>
          <div className="insight-block"><b>Authorized complaint history</b>
            {insights.recentComplaints.length?<div className="insight-list">{insights.recentComplaints.map(c=><div className="insight-row" key={c.id}><div><strong>{c.reference} · {readableStatus(c.category)}</strong><small>{c.description}</small></div><span className={`insight-badge ${c.status==='OPEN'||c.status==='UNDER_REVIEW'?'warn':''}`}>{readableStatus(c.status)}</span></div>)}</div>:<span className="insight-empty">No complaints or disputes recorded for this customer.</span>}
          </div>
        </>:null}
      </section>}
      {profile.role==='PROVIDER'&&<section className="customer-records"><h3>Provider review</h3>
        {insightsLoading?<div className="history-loading"><span className="spinner"/>Loading provider records…</div>:insightsError?<div className="history-error">{insightsError}</div>:insights?<>
          <div className="insight-kpi-row">
            <div><span>Completed jobs</span><b>{insights.providerPerformance?.completedJobs??0}</b><small>{insights.providerPerformance?.totalJobs??0} total · {insights.providerPerformance?.cancelledJobs??0} cancelled</small></div>
            <div><span>Customer rating</span><b>{insights.providerPerformance?.averageRating!=null?`${insights.providerPerformance.averageRating} / 5`:'—'}</b><small>{insights.providerPerformance?.reviewCount??0} published reviews</small></div>
            <div><span>Complaints</span><b>{insights.complaintStats.total}</b><small>{insights.complaintStats.open} open · {insights.complaintStats.resolved} resolved</small></div>
          </div>
          <div className="customer-record-grid">
            <div><b>Service categories</b>{insights.serviceCategories.length?<div className="insight-chips">{insights.serviceCategories.map(cat=><span className="insight-chip" key={cat}>{cat}</span>)}</div>:<span>No approved categories assigned yet.</span>}</div>
            <div><b>Service areas</b>{insights.serviceAreas.length?<div className="insight-chips">{insights.serviceAreas.map(area=><span className="insight-chip area" key={area}>{area}</span>)}</div>:<span>No active coverage areas configured yet.</span>}</div>
          </div>
          {insights.suspiciousSignals.length>0&&<div className="insight-block"><b>Activity alerts</b><ul className="insight-signal-list">{insights.suspiciousSignals.map((signal,idx)=><li key={idx}>{signal}</li>)}</ul></div>}
          <div className="insight-block"><b>Recent provider activity</b>
            {insights.recentBookings.length?<div className="insight-list">{insights.recentBookings.map(b=><div className="insight-row" key={b.id}><div><strong>{b.serviceName}</strong><small>{b.reference}{b.scheduledAt?` · ${formatDate(b.scheduledAt)}`:''}</small></div><div className="insight-row-end"><span className="insight-badge">{readableStatus(b.status)}</span>{b.value!==null&&<b>৳{Number(b.value).toLocaleString('en-BD')}</b>}</div></div>)}</div>:<span className="insight-empty">No booking activity recorded for this provider yet.</span>}
          </div>
          <div className="insight-block"><b>Provider complaints</b>
            {insights.recentComplaints.length?<div className="insight-list">{insights.recentComplaints.map(c=><div className="insight-row" key={c.id}><div><strong>{c.reference} · {readableStatus(c.category)}</strong><small>{c.description}</small></div><span className={`insight-badge ${c.status==='OPEN'||c.status==='UNDER_REVIEW'?'warn':''}`}>{readableStatus(c.status)}</span></div>)}</div>:<span className="insight-empty">No complaints or disputes recorded against this provider.</span>}
          </div>
        </>:null}
      </section>}
      {verificationMode&&<section className="customer-records"><h3>Submitted documents</h3>{documentsError?<p className="history-error">{documentsError}</p>:documents.length?<div className="verification-doc-list">{documents.map(doc=><div className="verification-doc" key={doc.id}><div><b>{doc.documentType.replaceAll('_',' ')}</b><span>{doc.filename} · {doc.contentType}</span></div><button className="row-action" onClick={()=>void previewDocument(doc.id)}>Secure preview <ArrowUpRight size={13}/></button></div>)}</div>:<div className="history-empty">No documents submitted for this provider yet.</div>}</section>}
      <div className="dialog-actions"><button className="button button-quiet" onClick={onClose}>Close</button>{verificationMode&&profile.status!=='DELETED'&&<button className="button button-quiet" onClick={()=>setRequestOpen(open=>!open)}>Request documents</button>}{profile.status!=='DELETED'&&profile.id!==currentUserId&&(profile.role!=='ADMIN'||currentUserRole==='ADMIN')&&<button className="button button-primary" onClick={onManage}>Manage access</button>}</div>
      {requestOpen&&<section className="customer-records"><label className="dialog-label">Documents and reason<textarea rows={3} maxLength={500} value={requestReason} onChange={event=>setRequestReason(event.target.value)} placeholder="List the missing documents and why they are needed"/></label><div className="dialog-actions"><button className="button button-quiet" onClick={()=>setRequestOpen(false)}>Cancel</button><button className="button button-primary" disabled={requestBusy||!requestReason.trim()} onClick={()=>void requestDocuments()}>{requestBusy?'Sending…':'Send request'}</button></div></section>}
      {requestMessage&&<p className="history-error" role="status">{requestMessage}</p>}
    </section>
  </div>
}

function AuditPage() {
  const location = useLocation()
  const queryFilters = new URLSearchParams(location.search)
  const initialFilters = {actorId:queryFilters.get('actorId')??'',actorRole:'',actionType:'',entityType:queryFilters.get('entityType')??'',entityId:queryFilters.get('entityId')??'',fromDate:'',toDate:''}
  const [result,setResult]=useState<Page<AuditRecord>|null>(null)
  const [page,setPage]=useState(0)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [refresh,setRefresh]=useState(0)
  const [selected,setSelected]=useState<AuditRecord|null>(null)
  const [filters,setFilters]=useState(initialFilters)
  const [draft,setDraft]=useState(initialFilters)
  useEffect(()=>{let current=true;setLoading(true);setError('');const params:Record<string,string|number>={page,size:20};Object.entries(filters).forEach(([key,value])=>{if(value)params[key]=value});api.get<Page<AuditRecord>>('/admin/audit-logs',{params}).then(r=>{if(current)setResult(r.data)}).catch(e=>{if(current)setError(messageForError(e))}).finally(()=>{if(current)setLoading(false)});return()=>{current=false}},[page,filters,refresh])
  function applyFilters(event:FormEvent){event.preventDefault();setFilters({...draft});setPage(0)}
  function clearFilters(){const empty={actorId:'',actorRole:'',actionType:'',entityType:'',entityId:'',fromDate:'',toDate:''};setDraft(empty);setFilters(empty);setPage(0)}
  const eventTime=(value:string)=>new Intl.DateTimeFormat('en-BD',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Dhaka'}).format(new Date(value))
  const actionLabel=(value:string)=>value.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,char=>char.toUpperCase())
  return <main className="page-content">
    <div className="page-heading">
      <div><span className="eyebrow">SECURITY &amp; GOVERNANCE</span><h1>Audit log</h1><p>Review who changed a record, what changed and when.</p></div>
      <div className="heading-actions"><span className="total-chip"><Shield size={16}/> Append-only history</span></div>
    </div>
    <section className="panel audit-panel">
      <div className="panel-heading audit-heading"><div><h2>Administrative activity</h2><p>Newest records first · {result?.totalElements.toLocaleString()??'—'} records</p></div><span className="audit-readonly"><Shield size={14}/> Read only</span></div>
      <form className="audit-filters" onSubmit={applyFilters}>
        <label>Actor ID<input value={draft.actorId} onChange={event=>setDraft({...draft,actorId:event.target.value})} placeholder="Full user ID"/></label>
        <label>Actor role<select value={draft.actorRole} onChange={event=>setDraft({...draft,actorRole:event.target.value})}><option value="">All roles</option>{(['ADMIN','SERVICE_MANAGER','REGIONAL_OPERATOR','SUPPORT_AGENT','PROVIDER','CUSTOMER'] as Role[]).map(role=><option key={role} value={role}>{roleLabel(role)}</option>)}</select></label>
        <label>Action<input value={draft.actionType} onChange={event=>setDraft({...draft,actionType:event.target.value})} placeholder="Search action"/></label>
        <label>Entity type<input value={draft.entityType} onChange={event=>setDraft({...draft,entityType:event.target.value})} placeholder="For example USER"/></label>
        <label>Entity ID<input value={draft.entityId} onChange={event=>setDraft({...draft,entityId:event.target.value})} placeholder="Search record ID"/></label>
        <label>From<input type="date" value={draft.fromDate} max={draft.toDate||undefined} onChange={event=>setDraft({...draft,fromDate:event.target.value})}/></label>
        <label>To<input type="date" value={draft.toDate} min={draft.fromDate||undefined} onChange={event=>setDraft({...draft,toDate:event.target.value})}/></label>
        <div className="audit-filter-actions"><button className="button button-primary" type="submit"><Search size={14}/>Apply filters</button><button className="button button-secondary" type="button" onClick={clearFilters}>Clear</button></div>
      </form>
      {error ? <ErrorState message={error} onRetry={()=>setRefresh(value=>value+1)}/> : <div className="table-wrap">
        <table className="users-table audit-table">
          <thead><tr><th>ACTOR</th><th>ACTION</th><th>RECORD</th><th>CHANGE</th><th>REQUEST</th><th>TIME</th><th></th></tr></thead>
          <tbody>
            {loading && Array.from({length:5},(_,i)=><tr key={i} className="loading-row"><td><span/></td><td><span/></td><td><span/></td><td><span/></td><td><span/></td><td><span/></td><td><span/></td></tr>)}
            {!loading && result?.content.map(entry=><tr key={entry.id} className="audit-row">
              <td className="audit-actor-cell"><span className="mobile-cell-label">Actor</span><b className="audit-role">{entry.actorRole?roleLabel(entry.actorRole as Role):'Role unavailable'}</b><small className="entity-id">{entry.actorId}</small></td>
              <td className="audit-action-cell"><span className="mobile-cell-label">Action</span><span className="action-tag"><Activity size={13}/>{actionLabel(entry.actionType)}</span></td>
              <td className="audit-record-cell"><span className="mobile-cell-label">Record</span><b>{entry.entityType}</b><small className="entity-id">{entry.entityId}</small></td>
              <td className="audit-change-cell"><span className="mobile-cell-label">Change</span><span className="change-copy">{entry.previousValue ?? '—'} <ArrowRight size={13}/> {entry.newValue ?? '—'}</span></td>
              <td className="audit-ip-cell mono-cell"><span className="mobile-cell-label">IP / device</span>{entry.remoteAddress??'IP unavailable'}<small className="audit-device-hint">{entry.userAgent?'Device details recorded':'Device details unavailable'}</small></td>
              <td className="audit-time-cell date-cell"><span className="mobile-cell-label">Time</span>{eventTime(entry.occurredAt)}</td>
              <td><button className="audit-review-button" onClick={()=>setSelected(entry)}>Details</button></td>
            </tr>)}
            {!loading && result?.content.length===0 && <tr className="empty-row"><td colSpan={7}><div className="empty-state"><div className="empty-icon"><Activity size={20}/></div><b>No matching audit records</b><p>Try another actor, action or date range.</p></div></td></tr>}
          </tbody>
        </table>
      </div>}
      {result && !error && <div className="table-footer"><span>{result.totalElements.toLocaleString()} audit records</span><div className="pagination"><button disabled={result.first||loading} aria-label="Previous page" onClick={()=>setPage(p=>Math.max(0,p-1))}><ChevronLeft size={17}/></button><span>Page {result.totalPages===0?0:result.number+1} of {result.totalPages}</span><button disabled={result.last||loading} aria-label="Next page" onClick={()=>setPage(p=>p+1)}><ChevronRight size={17}/></button></div></div>}
    </section>
    <div className="table-footnote"><Shield size={15}/> Audit records are append-only in the application. Existing records may not include role or device details collected by newer versions.</div>
    {selected&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setSelected(null)}}><section className="status-dialog audit-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="audit-detail-title"><div className="dialog-top"><div><span className="eyebrow">AUDIT RECORD</span><h2 id="audit-detail-title">{actionLabel(selected.actionType)}</h2></div><button className="icon-button" aria-label="Close details" onClick={()=>setSelected(null)}><X size={17}/></button></div><div className="audit-detail-grid"><div><span>Actor</span><b>{selected.actorRole?roleLabel(selected.actorRole as Role):'Role unavailable'}</b><code>{selected.actorId}</code></div><div><span>Timestamp</span><b>{eventTime(selected.occurredAt)}</b></div><div><span>Entity type</span><b>{selected.entityType}</b></div><div><span>Entity ID</span><code>{selected.entityId}</code></div><div><span>IP address</span><code>{selected.remoteAddress??'Not recorded'}</code></div><div><span>Device / client</span><code>{selected.userAgent??'Not recorded for this event'}</code></div><div className="audit-detail-value"><span>Previous value</span><pre>{selected.previousValue??'Not supplied for this action'}</pre></div><div className="audit-detail-value"><span>New value</span><pre>{selected.newValue??'Not supplied for this action'}</pre></div></div><div className="dialog-actions"><button className="button button-quiet" onClick={()=>setSelected(null)}>Close</button></div></section></div>}
  </main>
}

function StatusPill({status}:{status:AccountStatus}) { return <span className={`status-pill ${status.toLowerCase()}`}><i/>{statusLabel(status)}</span> }
function ErrorState({message,onRetry}:{message:string;onRetry:()=>void}) { return <div className="error-state"><div className="error-mark">!</div><b>We couldn’t load this view</b><p>{message}</p><button className="button button-quiet" onClick={onRetry}>Try again</button></div> }
function ScreenLoading(){return <AdminLoadingScreen/>}
function initials(name:string){return name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()}
function roleLabel(role:Role){return ({CUSTOMER:'Customer',PROVIDER:'Provider',SERVICE_MANAGER:'Manager',REGIONAL_OPERATOR:'Regional operator',SUPPORT_AGENT:'Support agent',ADMIN:'Admin'})[role]}
function statusLabel(status:AccountStatus){return ({ACTIVE:'Active',INACTIVE:'Inactive',SUSPENDED:'Suspended',PENDING_VERIFICATION:'Pending verification',DELETED:'Deleted'})[status]}
function formatDate(value:string){return new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Dhaka'}).format(new Date(value))}
