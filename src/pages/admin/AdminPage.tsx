import { lazy, Suspense, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Bell, BriefcaseBusiness, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, LayoutDashboard, LogOut, Monitor, Moon, Search, Settings, Shield, SlidersHorizontal, Sun, Users, X } from 'lucide-react'
import { api, messageForError, type Account, type AccountStatus, type AuditRecord, type Overview, type Page, type Role } from '../../api'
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

type SessionUser = { id: string; fullName: string; email: string; role: Role; emailVerified: boolean; permissions: string[] }
type AdminPreferences = { version:3; color: 'default'|'brand'|'professional'|'teal'|'rose'|'purple'|'indigo'|'amber'|'emerald'|'cyan'|'slate'; scheme: 'auto'|'light'|'dark'; layout: 'futuristic'|'dense'|'classic'|'classy'|'compact'; sidebar:'light'|'navy' }
const defaultAdminPreferences: AdminPreferences = { version:3, color:'teal', scheme:'light', layout:'classic', sidebar:'navy' }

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
  const [user, setUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    if (!sessionStorage.getItem('bb_access_token')) { setLoading(false); return }
    api.get<SessionUser>('/auth/me').then(({ data }) => setUser(data)).catch(() => {
      sessionStorage.removeItem('bb_access_token')
    }).finally(() => setLoading(false))
  }, [])
  return { user, setUser, loading }
}

export function App() {
  const session = useSession()
  return <Routes>
    <Route path="/admin/login" element={<Navigate to="/login" replace />} />
    <Route path="/admin/*" element={session.loading ? <ScreenLoading /> : session.user && (session.user.role === 'ADMIN' || session.user.permissions.length > 0) ? <AdminShell user={session.user} onLogout={() => { sessionStorage.removeItem('bb_access_token'); session.setUser(null) }} /> : <Navigate to="/admin/login" replace />} />
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </Routes>
}

function AdminShell({ user, onLogout }: { user: SessionUser; onLogout: () => void }) {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [settingsOpen,setSettingsOpen]=useState(false)
  const [accountOpen,setAccountOpen]=useState(false)
  const [globalSearchOpen,setGlobalSearchOpen]=useState(false)
  const [globalSearch,setGlobalSearch]=useState('')
  const [collapsedGroups,setCollapsedGroups]=useState<Record<string,boolean>>({})
  const [preferences,setPreferences]=useState<AdminPreferences>(()=>{
    try{const saved=JSON.parse(localStorage.getItem('bb_admin_preferences')||'{}');if(saved.version===3)return {...defaultAdminPreferences,...saved};const migratedColor=saved.color==='blue'?'brand':saved.color==='violet'?'purple':saved.color;return {...defaultAdminPreferences,color:(migratedColor??defaultAdminPreferences.color) as AdminPreferences['color'],scheme:'light',sidebar:'navy',layout:(['futuristic','dense','classic','classy','compact'].includes(saved.layout)?saved.layout:defaultAdminPreferences.layout) as AdminPreferences['layout']}}catch{return defaultAdminPreferences}
  })
  useEffect(()=>{
    document.documentElement.dataset.adminColor=preferences.color
    document.documentElement.dataset.adminScheme=preferences.scheme
    document.documentElement.dataset.adminLayout=preferences.layout
    document.documentElement.dataset.adminSidebar=preferences.sidebar
    localStorage.setItem('bb_admin_preferences',JSON.stringify(preferences))
    const media=window.matchMedia('(prefers-color-scheme: dark)')
    const syncScheme=()=>{document.documentElement.dataset.adminEffectiveScheme=preferences.scheme==='auto'?(media.matches?'dark':'light'):preferences.scheme}
    syncScheme()
    media.addEventListener('change',syncScheme)
    return ()=>media.removeEventListener('change',syncScheme)
  },[preferences])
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
      <header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><SlidersHorizontal size={19}/></button><div className="crumbs"><span>Workspace</span><span className="crumb-slash">/</span><b>{title}</b></div><div className="top-actions"><div className="global-search-wrap"><button className="icon-button" aria-label="Search admin sections" aria-expanded={globalSearchOpen} onClick={()=>{setGlobalSearchOpen(open=>!open);setGlobalSearch('')}}><Search size={18}/></button>{globalSearchOpen&&<div className="global-search-popover"><div className="global-search-input"><Search size={16}/><input autoFocus value={globalSearch} onChange={event=>setGlobalSearch(event.target.value)} placeholder="Search admin sections…" onKeyDown={event=>{if(event.key==='Escape')setGlobalSearchOpen(false)}}/><kbd>ESC</kbd></div><div className="global-search-results">{matchingSections.length?matchingSections.map(item=><Link key={item.key} to={item.key==='overview'?'/admin':`/admin/${item.key}`} onClick={()=>setGlobalSearchOpen(false)}>{item.icon}<span>{item.label}</span><ArrowUpRight size={14}/></Link>):<div className="global-search-empty">No matching admin sections</div>}</div></div>}</div><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18}/><i/></button><div className="top-divider"/><div className="account-menu-wrap"><button className="user-menu user-menu-button" aria-expanded={accountOpen} onClick={()=>setAccountOpen(open=>!open)}><div className="avatar">{user.fullName.split(' ').map(part => part[0]).slice(0,2).join('').toUpperCase()}</div><div className="user-menu-copy"><b>{user.fullName}</b><span>{roleLabel(user.role)}</span></div><ChevronDown size={14}/></button>{accountOpen&&<><button className="account-menu-dismiss" aria-label="Close account menu" onClick={()=>setAccountOpen(false)}/><div className="account-dropdown"><div className="account-dropdown-identity"><span>Signed in as</span><b>{user.email}</b></div><Link to="/admin/profile" onClick={()=>setAccountOpen(false)}><Users size={17}/>Profile</Link><button onClick={()=>{setAccountOpen(false);setSettingsOpen(true)}}><Settings size={17}/>Appearance settings</button><button className="account-signout" onClick={onLogout}><LogOut size={17}/>Sign out</button></div></>}</div></div></header>
      <Routes>
        <Route index element={<OverviewPage user={user}/>} />
        <Route path="users" element={<UsersPage/>} />
        <Route path="customers" element={<CustomerManagementPage/>} />
        <Route path="providers" element={<ProviderManagementPage/>} />
        <Route path="provider-verification" element={<ProviderVerificationPage/>} />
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
        <Route path="regional-operators" element={<UsersPage initialRole="REGIONAL_OPERATOR" pageTitle="Regional operator management"/>} />
        <Route path="support-team" element={<UsersPage initialRole="SUPPORT_AGENT" pageTitle="Support team management"/>} />
        <Route path="audit" element={<AuditPage/>} />
        <Route path="profile" element={<ProfileSettings user={user}/>} />
        <Route path=":section" element={<AdminSectionPage/>} />
      </Routes>
      <footer className="footer"><span>© 2026 BashaBondhu</span><span>Admin workspace <i/> System operational</span></footer>
    </div>
    <button className="settings-fab" aria-label="Open appearance settings" onClick={()=>setSettingsOpen(true)}><Settings size={19}/></button>
    {settingsOpen&&<SettingsPanel preferences={preferences} onChange={setPreferences} onClose={()=>setSettingsOpen(false)}/>}
  </div>
}

function SettingsPanel({preferences,onChange,onClose}:{preferences:AdminPreferences;onChange:(value:AdminPreferences)=>void;onClose:()=>void}){
  const colors: {id:AdminPreferences['color'];label:string;swatch:string}[]=[{id:'default',label:'Default',swatch:'#c6a126'},{id:'brand',label:'Brand',swatch:'#2389cf'},{id:'professional',label:'Professional',swatch:'#252a32'},{id:'teal',label:'Teal',swatch:'#119b8e'},{id:'rose',label:'Rose',swatch:'#e11d48'},{id:'purple',label:'Purple',swatch:'#9333ea'},{id:'indigo',label:'Indigo',swatch:'#4f46e5'},{id:'amber',label:'Amber',swatch:'#f59e0b'},{id:'emerald',label:'Emerald',swatch:'#10b981'},{id:'cyan',label:'Cyan',swatch:'#06b6d4'},{id:'slate',label:'Slate',swatch:'#64748b'}]
  const schemes: {id:AdminPreferences['scheme'];label:string;icon:ReactNode}[]=[{id:'auto',label:'Auto',icon:<Monitor size={14}/>},{id:'light',label:'Light',icon:<Sun size={14}/>},{id:'dark',label:'Dark',icon:<Moon size={14}/>}]
  const layouts: {id:AdminPreferences['layout'];label:string}[]=[{id:'futuristic',label:'Futuristic'},{id:'dense',label:'Dense'},{id:'classic',label:'Classic'},{id:'classy',label:'Classy'},{id:'compact',label:'Compact'}]
  const sidebars: {id:AdminPreferences['sidebar'];label:string;swatch:string}[]=[{id:'light',label:'Light',swatch:'#ffffff'},{id:'navy',label:'Navy',swatch:'#142b4a'}]
  return <><button className="settings-scrim" aria-label="Close appearance settings" onClick={onClose}/><aside className="settings-panel" aria-label="Appearance settings"><div className="settings-panel-head"><div><span className="eyebrow">PERSONALIZE</span><h2><Settings size={17}/>Settings</h2></div><button className="icon-button" onClick={onClose} aria-label="Close settings"><X size={18}/></button></div><section className="settings-section"><h3>COLOR</h3><div className="theme-grid">{colors.map(color=><button key={color.id} className={preferences.color===color.id?'theme-choice selected':'theme-choice'} onClick={()=>onChange({...preferences,color:color.id})}><i style={{background:color.swatch}}/>{color.label}{preferences.color===color.id&&<span className="theme-check">✓</span>}</button>)}</div></section><section className="settings-section"><h3>SCHEME</h3><div className="scheme-options">{schemes.map(scheme=><button key={scheme.id} className={preferences.scheme===scheme.id?'scheme-choice selected':'scheme-choice'} onClick={()=>onChange({...preferences,scheme:scheme.id})}>{scheme.icon}{scheme.label}</button>)}</div></section><section className="settings-section"><h3>SIDEBAR</h3><div className="theme-grid sidebar-theme-grid">{sidebars.map(sidebar=><button key={sidebar.id} className={preferences.sidebar===sidebar.id?'theme-choice selected':'theme-choice'} onClick={()=>onChange({...preferences,sidebar:sidebar.id})}><i style={{background:sidebar.swatch}}/>{sidebar.label}</button>)}</div></section><section className="settings-section"><h3>LAYOUT</h3><div className="layout-grid">{layouts.map(layout=><button key={layout.id} className={preferences.layout===layout.id?'layout-choice selected':'layout-choice'} onClick={()=>onChange({...preferences,layout:layout.id})}><span className={`layout-preview preview-${layout.id}`}><i/><i/><i/><i/></span><b>{layout.label}</b></button>)}</div></section><button className="settings-reset" onClick={()=>onChange(defaultAdminPreferences)}>Reset to default</button><div className="settings-note"><Shield size={15}/> Preferences are saved in this browser.</div></aside></>
}

function OverviewPage({ user }: { user: SessionUser }) {
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'overview'|'people'|'operations'|'finance'|'platform'>('overview')
  async function load() {
    setLoading(true)
    setError('')
    try { const response = await api.get<Overview>('/admin/overview'); setData(response.data) }
    catch (failure) { setError(messageForError(failure)) }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  const totalUsers = data ? data.users.customers + data.users.providers + data.users.managers + data.users.regionalOperators + data.users.supportAgents : 0
  const tabs = [{id:'overview',label:'Overview'},{id:'people',label:'People & access'},{id:'operations',label:'Operations'},{id:'finance',label:'Finance'},{id:'platform',label:'Platform'}] as const
  return <main className="page-content">
    <div className="dashboard-welcome"><div><span className="eyebrow">ADMINISTRATION / OVERVIEW</span><h1>Welcome back, {user.fullName.split(' ')[0]}.</h1><p>Your BashaBondhu workspace overview and today’s priorities.</p></div><div className="heading-date"><Clock3 size={15}/>{new Intl.DateTimeFormat('en-GB',{dateStyle:'long',timeZone:'Asia/Dhaka'}).format(new Date())}</div></div>
    <nav className="dashboard-tabs" aria-label="Dashboard sections">{tabs.map(item=><button key={item.id} className={tab===item.id?'dashboard-tab active':'dashboard-tab'} aria-current={tab===item.id?'page':undefined} onClick={()=>setTab(item.id)}>{item.label}</button>)}</nav>
    {error ? <ErrorState message={error} onRetry={()=>void load()}/> : <>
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
        <ChartPanel title="Monthly revenue trends" points={data?.charts.monthlyRevenue} kind="revenue"/>
        <ChartPanel title="User registration trends" points={data?.charts.registrations} kind="users"/>
        <ChartPanel title="Service category popularity" points={data?.charts.categoryPopularity} kind="categories"/>
        <ChartPanel title="Division-wise service demand" points={data?.charts.divisionDemand} kind="locations"/>
        <ChartPanel title="Provider performance" points={data?.charts.providerPerformance} kind="providers"/>
        <ChartPanel title="Customer satisfaction" points={data?.charts.customerSatisfaction} kind="ratings"/>
        <ChartPanel title="Payment method distribution" points={data?.charts.paymentMethods} kind="payments"/>
      </div></section>}
      <div className="data-note"><Shield size={16}/><span>{totalUsers.toLocaleString()} user accounts and {data?.platform.activeServices.toLocaleString() ?? '—'} active services are connected. Booking, finance, location, support and review data will appear when their backend modules are connected.</span><Link to="/admin/users">Manage users <ArrowRight size={14}/></Link></div>
      {loading && <div className="dashboard-loading"><span className="spinner"/>Loading platform metrics…</div>}
    </>}
  </main>
}


function DashboardSection({ title, detail, children }: { title: string; detail: string; children: ReactNode }) {
  return <section className="dashboard-section"><div className="dashboard-section-title"><div><h2>{title}</h2><p>{detail}</p></div></div><div className="metric-grid">{children}</div></section>
}
function MetricCard({ label, value, icon, tone, currency = false, suffix = '' }: { label: string; value: number | null | undefined; icon: ReactNode; tone: string; currency?: boolean; suffix?: string }) {
  const unavailable = value === null || value === undefined
  const formatted = unavailable ? '—' : currency ? `৳${value.toLocaleString('en-BD')}` : value.toLocaleString('en-BD')
  return <article className={`metric-card ${unavailable ? 'metric-unavailable' : ''}`}><span className={`metric-icon ${tone}`}>{icon}</span><span className="metric-label">{label}</span><strong className="metric-value">{formatted}{!unavailable && suffix && <small>{suffix}</small>}</strong>{unavailable && <span className="metric-hint">Not connected</span>}</article>
}
function ChartPanel({ title, points, kind }: { title: string; points?: { label: string; value: number }[]; kind: string }) {
  const maximum = points?.reduce((largest, point) => Math.max(largest, point.value), 0) ?? 0
  return <section className="chart-panel"><div className="chart-panel-head"><div><h3>{title}</h3><p>Platform-wide view</p></div><span className="chart-menu" aria-hidden="true">•••</span></div>{points?.length ? <div className="chart-values">{points.map(point=><div className="chart-value-row" key={point.label}><span>{point.label}</span><div><i style={{width:`${maximum ? Math.max(3,point.value/maximum*100) : 0}%`}}/></div><b>{point.value.toLocaleString()}</b></div>)}</div> : <div className="chart-empty"><span className={`chart-empty-icon ${kind}`}><Activity size={18}/></span><b>Waiting for {kind} data</b><p>This chart will fill when the related platform records are available.</p></div>}</section>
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

function ProfileSettings({ user }: { user: SessionUser }) {
  return <main className="page-content"><div className="page-heading"><div><span className="eyebrow">ACCOUNT</span><h1>Profile settings</h1><p>Your account details and access level.</p></div></div><section className="panel profile-panel"><div className="profile-avatar">{initials(user.fullName)}</div><div><span className="eyebrow">{roleLabel(user.role).toUpperCase()}</span><h2>{user.fullName}</h2><p>{user.email}</p><span className="profile-role"><Shield size={14}/> {roleLabel(user.role)}</span></div></section></main>
}

function UsersPage({ initialRole = '', initialStatus = '', pageTitle = 'User management', apiBase = '/admin/users', providerMode = false, verificationMode = false }: { initialRole?: string; initialStatus?: string; pageTitle?: string; apiBase?: string; providerMode?: boolean; verificationMode?: boolean }) {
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
  const [busyId, setBusyId] = useState('')
  const [toast, setToast] = useState('')
  async function load(nextPage = page) {
    setLoading(true); setError('')
    try { const { data } = await api.get<Page<Account>>(apiBase, { params: { q: query || undefined, role: providerMode||verificationMode ? undefined : role || undefined, status: status || undefined, page: nextPage, size: 10 } }); setPageData(data) }
    catch (failure) { setError(messageForError(failure)) }
    finally { setLoading(false) }
  }
  useEffect(() => { void load(page) }, [query, role, status, page, apiBase, providerMode])
  useEffect(() => { setRole(initialRole); setStatus(initialStatus); setPage(0) }, [initialRole, initialStatus])
  function search(event: FormEvent) { event.preventDefault(); setPage(0); setQuery(searchInput.trim()) }
  async function changeAccess(nextRole: Role, nextStatus: AccountStatus, reason: string) {
    if (!selected) return
    setBusyId(selected.id)
    try {
      if(providerMode) await api.patch(`/admin/providers/${selected.id}/status`, { status: nextStatus, reason })
      else if(verificationMode) await api.patch(`/admin/provider-verification/${selected.id}/decision`, { decision: nextStatus==='ACTIVE'?'APPROVE':nextStatus==='INACTIVE'?'REJECT':'SUSPEND', reason })
      else await api.patch(`/admin/users/${selected.id}/access`, { role: nextRole, status: nextStatus, reason })
      setSelected(null); setToast(verificationMode?'Provider verification decision saved.':providerMode?'Provider status updated.':'Account role and access updated.'); await load(page); window.setTimeout(() => setToast(''), 3500)
    }
    catch (failure) { setToast(messageForError(failure)); window.setTimeout(() => setToast(''), 4500) }
    finally { setBusyId('') }
  }
  const total = pageData?.totalElements ?? 0
  return <main className="page-content">
    <div className="page-heading"><div><span className="eyebrow">PEOPLE & ACCESS</span><h1>{pageTitle}</h1><p>{verificationMode?'Review pending provider applications, documents and verification decisions.':providerMode?'Review provider profiles, account activity and access restrictions.':initialRole==='CUSTOMER'?'Review customer accounts, account history and access restrictions.':'Review accounts and manage platform access with a clear audit trail.'}</p></div><div className="heading-actions"><span className="total-chip"><Users size={16}/>{total.toLocaleString()} {providerMode||verificationMode?'providers':initialRole==='CUSTOMER'?'customers':'accounts'}</span></div></div>
    <section className="panel users-panel">
      <div className="users-toolbar"><form className="search-form" onSubmit={search}><Search size={17}/><input aria-label={`Search ${providerMode||verificationMode?'providers':'users'}`} value={searchInput} onChange={e=>setSearchInput(e.target.value)} placeholder="Search name, email, phone or ID"/><button type="submit">Search</button></form><div className="filters">{!providerMode&&!verificationMode&&<label><span className="sr-only">Filter by role</span><select value={role} onChange={e=>{setRole(e.target.value);setPage(0)}}><option value="">All roles</option><option value="CUSTOMER">Customer</option><option value="PROVIDER">Provider</option><option value="SERVICE_MANAGER">Service manager</option><option value="REGIONAL_OPERATOR">Regional operator</option><option value="SUPPORT_AGENT">Support agent</option><option value="ADMIN">Admin</option></select></label>}<label><span className="sr-only">Filter by status</span><select value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="SUSPENDED">Suspended</option><option value="PENDING_VERIFICATION">Pending verification</option><option value="DELETED">Deleted</option></select></label></div></div>
      {error ? <ErrorState message={error} onRetry={()=>void load(page)}/> : <div className="table-wrap"><table className="users-table"><thead><tr><th>USER</th><th>ROLE</th><th>STATUS</th><th>EMAIL CHECK</th><th>JOINED</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>
        {loading ? Array.from({length:5},(_,i)=><tr key={i} className="loading-row"><td><span/><span/></td><td><span/></td><td><span/></td><td><span/></td><td><span/></td><td/></tr>) : pageData?.content.map(account=><tr key={account.id} className="user-row"><td className="user-main-cell"><div className="account-cell"><div className={`table-avatar avatar-${account.role.toLowerCase()}`}>{initials(account.fullName)}</div><div><b>{account.fullName}</b><small>{account.email}</small>{account.phone && <small>{account.phone}</small>}</div></div></td><td className="user-role-cell"><span className="mobile-cell-label">Role</span><span className="role-pill">{roleLabel(account.role)}</span></td><td className="user-status-cell"><span className="mobile-cell-label">Status</span><StatusPill status={account.status}/></td><td className="user-verify-cell"><span className="mobile-cell-label">Email</span><span className={account.emailVerified?'verified-text':'unverified-text'}><i/>{account.emailVerified?'Verified':'Unverified'}</span></td><td className="user-date-cell date-cell"><span className="mobile-cell-label">Joined</span>{formatDate(account.createdAt)}</td><td className="user-action-cell"><button className="row-action view-action" onClick={()=>setViewing(account)} aria-label={`${verificationMode?'Review':'View'} ${account.fullName}`}>{verificationMode?'Review':'View'}</button><button className="row-action" disabled={account.role==='ADMIN'||account.status==='DELETED'} onClick={()=>setSelected(account)} aria-label={`${verificationMode?'Decide verification for':'Manage'} ${account.fullName}`}>{verificationMode?'Decide':'Manage'} <ArrowDown size={13}/></button></td></tr>)}
        {!loading && pageData?.content.length===0 && <tr className="empty-row"><td colSpan={6}><div className="empty-state"><div className="empty-icon"><Search size={20}/></div><b>No users found</b><p>Try a different search term or clear the filters.</p><button className="button button-quiet" onClick={()=>{setSearchInput('');setQuery('');setRole('');setStatus('')}}>Clear filters</button></div></td></tr>}
      </tbody></table></div>}
      {pageData && !error && <div className="table-footer"><span>Showing {total===0?0:pageData.number*pageData.size+1}–{Math.min((pageData.number+1)*pageData.size,total)} of {total.toLocaleString()} users</span><div className="pagination"><button disabled={pageData.first||loading} aria-label="Previous page" onClick={()=>setPage(p=>Math.max(0,p-1))}><ChevronLeft size={17}/></button><span>Page {pageData.totalPages===0?0:pageData.number+1} of {pageData.totalPages}</span><button disabled={pageData.last||loading} aria-label="Next page" onClick={()=>setPage(p=>p+1)}><ChevronRight size={17}/></button></div></div>}
    </section>
    <div className="table-footnote"><Shield size={15}/> Administrator account changes are recorded in <Link to="/admin/audit">Audit history <ArrowRight size={13}/></Link></div>
    {selected && <AccessDialog account={selected} busy={busyId===selected.id} allowRoleChange={!providerMode&&!verificationMode} verificationMode={verificationMode} onClose={()=>setSelected(null)} onSave={changeAccess}/>}
    {viewing && <UserProfileDialog account={viewing} resourceBase={providerMode||verificationMode?'/admin/providers':'/admin/users'} verificationMode={verificationMode} onClose={()=>setViewing(null)} onManage={()=>{setSelected(viewing);setViewing(null)}}/>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </main>
}

function CustomerManagementPage() {
  return <UsersPage initialRole="CUSTOMER" pageTitle="Customer management"/>
}

function ProviderManagementPage() {
  return <UsersPage initialRole="PROVIDER" pageTitle="Provider management" apiBase="/admin/providers" providerMode/>
}

function ProviderVerificationPage() {
  return <UsersPage initialRole="PROVIDER" initialStatus="PENDING_VERIFICATION" pageTitle="Provider verification" apiBase="/admin/providers" verificationMode/>
}

function AccessDialog({ account, busy, allowRoleChange, verificationMode=false, onClose, onSave }: { account: Account; busy: boolean; allowRoleChange:boolean; verificationMode?:boolean; onClose:()=>void; onSave:(role:Role,status:AccountStatus,reason:string)=>Promise<void> }) {
  const [role,setRole]=useState<Role>(account.role)
  const [status,setStatus]=useState<AccountStatus>(account.status)
  const [reason,setReason]=useState('')
  const changed=(allowRoleChange&&role!==account.role)||status!==account.status
  return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className="status-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div className="dialog-top"><div className="dialog-icon"><Shield size={18}/></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18}/></button></div><h2 id="dialog-title">{verificationMode?'Provider verification decision':allowRoleChange?'Manage account access':'Manage provider status'}</h2><p>{verificationMode?'Approve, reject or suspend the verification for':'Activate, suspend or restore access for'} <b>{account.fullName}</b>. {verificationMode?'A reason is required and recorded in verification history.':'Every change is recorded in the admin audit history.'}</p>{allowRoleChange&&<label className="dialog-label">Account role<select value={role} onChange={e=>setRole(e.target.value as Role)}><option value="CUSTOMER">Customer</option><option value="PROVIDER">Provider</option><option value="SERVICE_MANAGER">Service manager</option><option value="REGIONAL_OPERATOR">Regional operator</option><option value="SUPPORT_AGENT">Support agent</option></select></label>}<label className="dialog-label">{verificationMode?'Decision':'Account status'}<select value={status} onChange={e=>setStatus(e.target.value as AccountStatus)}><option value="ACTIVE">{verificationMode?'Approve provider':'Active'}</option><option value="INACTIVE">{verificationMode?'Reject application':'Inactive'}</option><option value="SUSPENDED">{verificationMode?'Suspend verification':'Suspended'}</option>{!verificationMode&&<option value="PENDING_VERIFICATION">Pending verification</option>}{verificationMode&&account.status==='PENDING_VERIFICATION'&&<option value="PENDING_VERIFICATION" disabled>Pending verification</option>}</select></label><label className="dialog-label">{verificationMode&&status==='INACTIVE'?'Rejection reason':'Reason'}<textarea rows={3} maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} placeholder={verificationMode&&status==='INACTIVE'?'Explain why this application is being rejected':'Add a brief reason for the audit record'}/></label><div className="dialog-actions"><button className="button button-quiet" onClick={onClose} disabled={busy}>Cancel</button><button className="button button-primary" disabled={busy||!changed||!reason.trim()} onClick={()=>void onSave(role,status,reason)}>{busy?'Saving…':verificationMode&&status==='ACTIVE'?'Approve provider':verificationMode&&status==='INACTIVE'?'Reject application':verificationMode?'Suspend verification':'Save changes'}</button></div></section></div>
}

function UserProfileDialog({ account, resourceBase = '/admin/users', verificationMode = false, onClose, onManage }: { account: Account; resourceBase?:string; verificationMode?:boolean; onClose:()=>void; onManage:()=>void }) {
  const [profile,setProfile]=useState(account)
  const [history,setHistory]=useState<AuditRecord[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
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
  return <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}>
    <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <div className="dialog-top"><div><span className="eyebrow">ACCOUNT PROFILE</span><h2 id="profile-title">User details</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18}/></button></div>
      <div className="profile-summary"><div className={`profile-avatar avatar-${profile.role.toLowerCase()}`}>{initials(profile.fullName)}</div><div className="profile-summary-copy"><b>{profile.fullName}</b><span>{profile.email}</span><div><span className="role-pill">{roleLabel(profile.role)}</span><StatusPill status={profile.status}/></div></div></div>
      <div className="profile-detail-grid"><div><span>Account ID</span><code>{profile.id}</code></div><div><span>Phone</span><b>{profile.phone||'Not provided'}</b></div><div><span>Email verification</span><b>{profile.emailVerified?'Verified':'Not verified'}</b></div><div><span>Joined</span><b>{formatDate(profile.createdAt)}</b></div></div>
      <div className="profile-history-head"><div><h3>Account history</h3><p>Status and admin actions for this account</p></div><span className="audit-readonly"><Shield size={14}/> Read only</span></div>
      <div className="profile-history-list">{loading?<div className="history-loading"><span className="spinner"/>Loading account history…</div>:error?<div className="history-error">{error}</div>:history.length?history.map(entry=><div className="history-entry" key={entry.id}><span className="history-entry-icon"><Activity size={14}/></span><div><b>{entry.actionType.replaceAll('_',' ').toLowerCase()}</b><p>{entry.previousValue||'—'} <ArrowRight size={12}/> {entry.newValue||'—'}</p><small>{formatDate(entry.occurredAt)} · admin {entry.actorId.slice(0,8)}</small></div></div>):<div className="history-empty">No admin actions recorded for this account yet.</div>}</div>
      {profile.role==='CUSTOMER'&&<section className="customer-records"><h3>Customer activity</h3><div className="customer-record-grid"><div><b>Booking history</b><span>Booking records are not connected to the admin API yet.</span></div><div><b>Complaint history</b><span>Authorized complaint records are not connected to the admin API yet.</span></div><div><b>Suspicious activity review</b><span>Review account changes above. Automated risk signals are not available.</span></div></div></section>}
      {profile.role==='PROVIDER'&&<section className="customer-records"><h3>Provider review</h3><div className="customer-record-grid"><div><b>Service categories</b><span>Provider category assignments are not stored in the current API.</span></div><div><b>Service areas</b><span>Provider coverage data is not connected to the current API.</span></div><div><b>Performance & complaints</b><span>Booking metrics and provider complaint records are not available yet.</span></div></div></section>}
      {verificationMode&&<section className="customer-records"><h3>Submitted documents</h3>{documentsError?<p className="history-error">{documentsError}</p>:documents.length?<div className="verification-doc-list">{documents.map(doc=><div className="verification-doc" key={doc.id}><div><b>{doc.documentType.replaceAll('_',' ')}</b><span>{doc.filename} · {doc.contentType}</span></div><button className="row-action" onClick={()=>void previewDocument(doc.id)}>Secure preview <ArrowUpRight size={13}/></button></div>)}</div>:<div className="history-empty">No documents submitted for this provider yet.</div>}</section>}
      <div className="dialog-actions"><button className="button button-quiet" onClick={onClose}>Close</button>{verificationMode&&profile.status!=='DELETED'&&<button className="button button-quiet" onClick={()=>setRequestOpen(open=>!open)}>Request documents</button>}{profile.role!=='ADMIN'&&profile.status!=='DELETED'&&<button className="button button-primary" onClick={onManage}>Manage access</button>}</div>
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
function ScreenLoading(){return <div className="screen-loading"><span className="spinner"/>Loading admin workspace</div>}
function initials(name:string){return name.split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()}
function roleLabel(role:Role){return ({CUSTOMER:'Customer',PROVIDER:'Provider',SERVICE_MANAGER:'Manager',REGIONAL_OPERATOR:'Regional operator',SUPPORT_AGENT:'Support agent',ADMIN:'Admin'})[role]}
function statusLabel(status:AccountStatus){return ({ACTIVE:'Active',INACTIVE:'Inactive',SUSPENDED:'Suspended',PENDING_VERIFICATION:'Pending verification',DELETED:'Deleted'})[status]}
function formatDate(value:string){return new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'Asia/Dhaka'}).format(new Date(value))}
