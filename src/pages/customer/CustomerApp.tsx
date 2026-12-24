import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Bell, CalendarDays, ChevronDown, Clock3, Compass, House, LogOut, Search, Shield, Sparkles, UserRound, Wrench } from 'lucide-react'
import { api, messageForError, type Page } from '../../api'

type Customer = { id: string; fullName: string; email: string; role: string; emailVerified: boolean }
type Service = { id: string; categorySlug: string; name: string; slug: string; description: string; pricingMethod: string; startingPrice: number | null; estimatedMinutes: number | null; includedTasks?: string[]; excludedTasks?: string[]; requirements?: string[]; warrantyEligible?: boolean }

export default function CustomerApp() {
  const [user, setUser] = useState<Customer | null>(null)
  const [checking, setChecking] = useState(Boolean(sessionStorage.getItem('bb_access_token')))
  const location = useLocation()
  useEffect(() => {
    if (!sessionStorage.getItem('bb_access_token')) return
    api.get<Customer>('/auth/me').then(({ data }) => setUser(data)).catch(() => {
      sessionStorage.removeItem('bb_access_token')
    }).finally(() => setChecking(false))
  }, [])
  if (checking) return <main className="customer-loading"><span className="spinner"/>Loading your account…</main>
  if (location.pathname === '/customer/login') return <Navigate to="/login" replace/>
  if (!user || user.role !== 'CUSTOMER') return <Navigate to="/login" replace/>
  return <CustomerWorkspace user={user} onLogout={() => { sessionStorage.removeItem('bb_access_token'); setUser(null) }}/>
}

function CustomerWorkspace({ user, onLogout }: { user: Customer; onLogout: () => void }) {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [services, setServices] = useState<Service[]>([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [serviceError, setServiceError] = useState('')
  useEffect(() => {
    api.get<Page<Service>>('/services?size=100').then(({ data }) => setServices(data.content)).catch(failure => setServiceError(messageForError(failure))).finally(() => setServicesLoading(false))
  }, [])
  const categories = useMemo(() => [...new Set(services.map(service => service.categorySlug))].sort(), [services])
  const filteredServices = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return normalized ? services.filter(service => `${service.name} ${service.categorySlug} ${service.description}`.toLowerCase().includes(normalized)) : services
  }, [services, query])
  const active = location.pathname === '/customer' ? 'overview' : location.pathname.split('/')[2] ?? 'overview'
  return <div className="customer-app">
    {menuOpen&&<button className="customer-mobile-scrim" aria-label="Close navigation" onClick={()=>setMenuOpen(false)}/>}
    <aside className={`customer-sidebar ${menuOpen?'is-open':''}`}><Link className="customer-brand" to="/customer"><span className="customer-brand-mark">B</span><span>Basha<span>Bondhu</span></span></Link><div className="customer-sidebar-label">YOUR HOME</div><nav aria-label="Customer navigation"><Link className={active==='overview'?'customer-nav-link active':'customer-nav-link'} to="/customer" onClick={()=>setMenuOpen(false)}><House size={17}/>Overview</Link><Link className={active==='services'?'customer-nav-link active':'customer-nav-link'} to="/customer/services" onClick={()=>setMenuOpen(false)}><Wrench size={17}/>Find a service</Link><Link className={active==='bookings'?'customer-nav-link active':'customer-nav-link'} to="/customer/bookings" onClick={()=>setMenuOpen(false)}><CalendarDays size={17}/>My bookings</Link></nav><div className="customer-sidebar-tip"><span><Shield size={15}/></span><b>Choose with confidence</b><p>Review service details and prices before you decide.</p></div><button className="customer-logout" onClick={onLogout}><LogOut size={17}/>Sign out</button></aside>
    <div className="customer-main"><header className="customer-topbar"><button className="customer-mobile-toggle" aria-label="Open navigation" onClick={()=>setMenuOpen(true)}><Compass size={18}/></button><div className="customer-breadcrumb"><span>My home</span><span>/</span><b>{active==='overview'?'Overview':active==='services'?'Find a service':'My bookings'}</b></div><div className="customer-top-actions"><button className="customer-header-icon" aria-label="Notifications"><Bell size={18}/></button><span className="customer-top-separator"/><div className="customer-account"><span className="customer-avatar">{initials(user.fullName)}</span><span><b>{user.fullName}</b><small>Customer</small></span><ChevronDown size={14}/></div></div></header>
      <main className="customer-content"><Routes>
        <Route index element={<CustomerOverview user={user} services={services} categories={categories} loading={servicesLoading} error={serviceError} query={query} setQuery={setQuery} filteredServices={filteredServices}/>}/>
        <Route path="services" element={<CustomerServices services={filteredServices} categories={categories} query={query} setQuery={setQuery} loading={servicesLoading} error={serviceError}/>}/>
        <Route path="bookings" element={<CustomerBookings/>}/>
      </Routes></main><footer className="customer-footer"><span>© 2026 BashaBondhu</span><span>Home services with care</span></footer>
    </div>
  </div>
}

function CustomerOverview({ user, services, categories, loading, error, query, setQuery, filteredServices }: { user: Customer; services: Service[]; categories: string[]; loading:boolean; error:string; query:string; setQuery:(value:string)=>void; filteredServices:Service[] }) {
  return <>
    <section className="customer-welcome"><div><span className="eyebrow">YOUR BASHA BONDHU HOME</span><h1>Welcome back, {user.fullName.split(' ')[0]}.</h1><p>What can we help you take care of today?</p></div><Link className="customer-primary-button welcome-book-button" to="/customer/services"><Search size={16}/>Browse services</Link></section>
    <nav className="customer-tabs" aria-label="Dashboard views"><span className="active">Overview</span><Link to="/customer/bookings">My bookings</Link><Link to="/customer/services">Browse services</Link></nav>
    <section className="customer-summary-grid" aria-label="Account summary"><CustomerSummary label="Bookings" value="—" note="Your service schedule" icon={<CalendarDays size={18}/>} tone="blue"/><CustomerSummary label="Services available" value={loading?'…':services.length.toLocaleString('en-BD')} note={`${categories.length} service categories`} icon={<Wrench size={18}/>} tone="teal"/><CustomerSummary label="Account" value={user.emailVerified?'Verified':'Active'} note={user.emailVerified?'Email verified':'Customer account'} icon={<BadgeCheck size={18}/>} tone="green"/><CustomerSummary label="Support" value="Here to help" note="Questions about a service?" icon={<Shield size={18}/>} tone="violet"/></section>
    <div className="customer-content-grid"><section className="customer-card customer-bookings-card"><div className="customer-card-head"><div><span className="eyebrow">YOUR SCHEDULE</span><h2>Recent bookings</h2><p>Keep track of services arranged for your home.</p></div><Link to="/customer/bookings">View all <ArrowRight size={14}/></Link></div><div className="customer-empty-bookings"><span className="customer-empty-icon"><CalendarDays size={20}/></span><b>Your bookings will appear here</b><p>Choose a service to start planning your next home visit.</p><Link to="/customer/services" className="customer-secondary-button">Explore services <ArrowRight size={14}/></Link></div></section>
      <section className="customer-card customer-profile-card"><div className="customer-card-head"><div><span className="eyebrow">ACCOUNT DETAILS</span><h2>Basic information</h2><p>Your customer account at a glance.</p></div><span className="customer-profile-icon"><UserRound size={18}/></span></div><div className="customer-profile-summary"><span className="customer-profile-avatar">{initials(user.fullName)}</span><div><b>{user.fullName}</b><span>{user.email}</span></div></div><div className="customer-profile-detail"><span>Account type</span><b>Customer</b></div><div className="customer-profile-detail"><span>Email status</span><b className={user.emailVerified?'verified':'pending'}>{user.emailVerified?'Verified':'Not verified'}</b></div><div className="customer-trust-note"><Shield size={15}/>Your account information is only used to provide your services.</div></section></div>
    <section className="customer-services-section"><div className="customer-section-head"><div><span className="eyebrow">HOME CARE, MADE EASIER</span><h2>Popular services</h2><p>Explore available help for your home.</p></div><div className="customer-services-head-actions"><label className="customer-inline-search"><Search size={14}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search services" aria-label="Search services"/></label><Link to="/customer/services">All services <ArrowRight size={14}/></Link></div></div><div className="customer-service-grid">{error?<div className="customer-inline-error">{error}</div>:loading?<CustomerServiceLoading/>:filteredServices.length?filteredServices.slice(0,4).map(service=><ServiceCard key={service.id} service={service}/>):<div className="customer-services-empty"><Sparkles size={18}/><b>Services are being prepared</b><span>Check back soon for available home services.</span></div>}</div></section>
  </>
}

function CustomerServices({services,categories,query,setQuery,loading,error}:{services:Service[];categories:string[];query:string;setQuery:(value:string)=>void;loading:boolean;error:string}){
  const [category,setCategory]=useState('')
  const visible=category?services.filter(service=>service.categorySlug===category):services
  return <><section className="customer-welcome"><div><span className="eyebrow">SERVICE CATALOGUE</span><h1>Find a service.</h1><p>Browse home services currently available on BashaBondhu.</p></div></section><section className="customer-catalogue-card"><div className="customer-catalogue-toolbar"><label className="customer-service-search"><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search a service or category" aria-label="Search services"/></label><label className="customer-category-select"><span className="sr-only">Filter by category</span><select value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option>{categories.map(item=><option key={item} value={item}>{readable(item)}</option>)}</select></label></div>{error?<div className="customer-catalogue-empty">{error}</div>:loading?<CustomerServiceLoading/>:visible.length?<div className="customer-service-grid catalogue-grid">{visible.map(service=><ServiceCard key={service.id} service={service}/>)}</div>:<div className="customer-catalogue-empty"><Search size={19}/><b>No services match your search</b><span>Try another term or category.</span></div>}</section></>
}

function CustomerBookings(){return <section className="customer-booking-page"><span className="customer-empty-icon"><CalendarDays size={21}/></span><span className="eyebrow">YOUR SCHEDULE</span><h1>My bookings</h1><p>Booking history and appointment management will be available here.</p><div className="customer-booking-note"><Clock3 size={16}/>The booking service is not connected yet.</div><Link className="customer-primary-button" to="/customer/services">Explore available services <ArrowRight size={15}/></Link></section>}

function CustomerSummary({label,value,note,icon,tone}:{label:string;value:string;note:string;icon:ReactNode;tone:string}){return <article className="customer-summary-card"><span className={`customer-summary-icon ${tone}`}>{icon}</span><span className="customer-summary-label">{label}</span><b>{value}</b><small>{note}</small></article>}
function ServiceCard({service}:{service:Service}){const hasDetails=Boolean(service.includedTasks?.length||service.excludedTasks?.length||service.requirements?.length||service.warrantyEligible);return <article className="customer-service-card"><div className="customer-service-art"><span><Wrench size={20}/></span><small>{readable(service.categorySlug)}</small></div><div className="customer-service-copy"><h3>{service.name}</h3><p>{service.description}</p><div className="customer-service-meta"><span>{service.startingPrice==null?'Price on request':`From ৳${Number(service.startingPrice).toLocaleString('en-BD')}`}</span>{service.estimatedMinutes&&<span><Clock3 size={12}/>{service.estimatedMinutes} min</span>}</div>{service.warrantyEligible&&<span className="customer-service-warranty"><BadgeCheck size={12}/>Warranty eligible</span>}{hasDetails&&<details className="customer-service-details"><summary>Service details</summary>{Boolean(service.includedTasks?.length)&&<section><b>Included</b><ul>{service.includedTasks?.map((task,index)=><li key={`included-${index}`}>{task}</li>)}</ul></section>}{Boolean(service.excludedTasks?.length)&&<section><b>Not included</b><ul>{service.excludedTasks?.map((task,index)=><li key={`excluded-${index}`}>{task}</li>)}</ul></section>}{Boolean(service.requirements?.length)&&<section><b>Before the visit</b><ul>{service.requirements?.map((item,index)=><li key={`requirement-${index}`}>{item}</li>)}</ul></section>}</details>}<button className="customer-service-cta" disabled title="Online booking will be available when the booking module is connected.">Booking coming soon</button></div></article>}
function CustomerServiceLoading(){return <div className="customer-service-loading"><span className="spinner"/>Loading available services…</div>}
function initials(name:string){return name.split(' ').filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()}
function readable(value:string){return value.toLowerCase().replaceAll('_',' ').replace(/\b\w/g,letter=>letter.toUpperCase())}
