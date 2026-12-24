import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Bell, CalendarDays, ChevronDown, Clock3, Compass, House, LogOut, MapPin, Search, Shield, Sparkles, UserRound, Wrench, X } from 'lucide-react'
import { api, messageForError, type Page, type PublicLocation, type LocationLevel, type BookingStatus, type AdminBooking } from '../../api'

type Customer = { id: string; fullName: string; email: string; role: string; emailVerified: boolean }
type BookingView = AdminBooking
type Service = { id: string; categorySlug: string; name: string; slug: string; description: string; pricingMethod: string; startingPrice: number | null; estimatedMinutes: number | null; includedTasks?: string[]; excludedTasks?: string[]; requirements?: string[]; warrantyEligible?: boolean; warrantyDurationDays?:number|null; warrantyTerms?:string|null }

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
  const [serviceLocation, setServiceLocation] = useState(() => localStorage.getItem('bb_service_location') || '')
  function updateServiceLocation(value: string) { setServiceLocation(value); if (value) localStorage.setItem('bb_service_location', value); else localStorage.removeItem('bb_service_location') }
  useEffect(() => {
    let current = true
    setServicesLoading(true); setServiceError('')
    if (!serviceLocation) { setServices([]); setServicesLoading(false); return }
    api.get<Page<Service>>('/services', { params: { size: 100, locationId: serviceLocation } }).then(({ data }) => { if (current) setServices(data.content) }).catch(failure => { if (current) setServiceError(messageForError(failure)) }).finally(() => { if (current) setServicesLoading(false) })
    return () => { current = false }
  }, [serviceLocation])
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
        <Route index element={<CustomerOverview user={user} services={services} categories={categories} loading={servicesLoading} error={serviceError} query={query} setQuery={setQuery} filteredServices={filteredServices} serviceLocation={serviceLocation} setServiceLocation={updateServiceLocation}/>}/>
        <Route path="services" element={<CustomerServices services={filteredServices} categories={categories} query={query} setQuery={setQuery} loading={servicesLoading} error={serviceError} serviceLocation={serviceLocation} setServiceLocation={updateServiceLocation}/>}/>
        <Route path="bookings" element={<CustomerBookings/>}/>
      </Routes></main><footer className="customer-footer"><span>© 2026 BashaBondhu</span><span>Home services with care</span></footer>
    </div>
  </div>
}

function CustomerOverview({ user, services, categories, loading, error, query, setQuery, filteredServices, serviceLocation, setServiceLocation }: { user: Customer; services: Service[]; categories: string[]; loading:boolean; error:string; query:string; setQuery:(value:string)=>void; filteredServices:Service[]; serviceLocation:string; setServiceLocation:(value:string)=>void }) {
  return <>
    <section className="customer-welcome"><div><span className="eyebrow">YOUR BASHA BONDHU HOME</span><h1>Welcome back, {user.fullName.split(' ')[0]}.</h1><p>What can we help you take care of today?</p></div><Link className="customer-primary-button welcome-book-button" to="/customer/services"><Search size={16}/>Browse services</Link></section>
    <nav className="customer-tabs" aria-label="Dashboard views"><span className="active">Overview</span><Link to="/customer/bookings">My bookings</Link><Link to="/customer/services">Browse services</Link></nav>
    <section className="customer-summary-grid" aria-label="Account summary"><CustomerSummary label="Bookings" value="—" note="Your service schedule" icon={<CalendarDays size={18}/>} tone="blue"/><CustomerSummary label="Services available" value={loading?'…':services.length.toLocaleString('en-BD')} note={`${categories.length} service categories`} icon={<Wrench size={18}/>} tone="teal"/><CustomerSummary label="Account" value={user.emailVerified?'Verified':'Active'} note={user.emailVerified?'Email verified':'Customer account'} icon={<BadgeCheck size={18}/>} tone="green"/><CustomerSummary label="Support" value="Here to help" note="Questions about a service?" icon={<Shield size={18}/>} tone="violet"/></section>
    <div className="customer-content-grid"><section className="customer-card customer-bookings-card"><div className="customer-card-head"><div><span className="eyebrow">YOUR SCHEDULE</span><h2>Recent bookings</h2><p>Keep track of services arranged for your home.</p></div><Link to="/customer/bookings">View all <ArrowRight size={14}/></Link></div><div className="customer-empty-bookings"><span className="customer-empty-icon"><CalendarDays size={20}/></span><b>Your bookings will appear here</b><p>Choose a service to start planning your next home visit.</p><Link to="/customer/services" className="customer-secondary-button">Explore services <ArrowRight size={14}/></Link></div></section>
      <section className="customer-card customer-profile-card"><div className="customer-card-head"><div><span className="eyebrow">ACCOUNT DETAILS</span><h2>Basic information</h2><p>Your customer account at a glance.</p></div><span className="customer-profile-icon"><UserRound size={18}/></span></div><div className="customer-profile-summary"><span className="customer-profile-avatar">{initials(user.fullName)}</span><div><b>{user.fullName}</b><span>{user.email}</span></div></div><div className="customer-profile-detail"><span>Account type</span><b>Customer</b></div><div className="customer-profile-detail"><span>Email status</span><b className={user.emailVerified?'verified':'pending'}>{user.emailVerified?'Verified':'Not verified'}</b></div><div className="customer-trust-note"><Shield size={15}/>Your account information is only used to provide your services.</div></section></div>
    <section className="customer-services-section"><div className="customer-section-head"><div><span className="eyebrow">HOME CARE, MADE EASIER</span><h2>Popular services</h2><p>Explore help available at your address.</p></div><div className="customer-services-head-actions"><label className="customer-inline-search"><Search size={14}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search services" aria-label="Search services"/></label><Link to="/customer/services">All services <ArrowRight size={14}/></Link></div></div><LocationPicker value={serviceLocation} onChange={setServiceLocation}/><div className="customer-service-grid">{!serviceLocation?<div className="customer-services-empty"><MapPin size={18}/><b>Choose your area to see services</b><span>Availability depends on your selected location.</span></div>:error?<div className="customer-inline-error">{error}</div>:loading?<CustomerServiceLoading/>:filteredServices.length?filteredServices.slice(0,4).map(service=><ServiceCard key={service.id} service={service}/>):<div className="customer-services-empty"><Sparkles size={18}/><b>No services are available here yet</b><span>Check another location or visit again later.</span></div>}</div></section>
  </>
}

function CustomerServices({services,categories,query,setQuery,loading,error,serviceLocation,setServiceLocation}:{services:Service[];categories:string[];query:string;setQuery:(value:string)=>void;loading:boolean;error:string;serviceLocation:string;setServiceLocation:(value:string)=>void}){
  const [category,setCategory]=useState('')
  const [bookingService,setBookingService]=useState<Service|null>(null)
  const [bookingError,setBookingError]=useState('')
  const [saving,setSaving]=useState(false)
  const visible=category?services.filter(service=>service.categorySlug===category):services
  async function createBooking(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!bookingService||!serviceLocation)return;setSaving(true);setBookingError('');const form=new FormData(event.currentTarget);try{await api.post('/bookings',{serviceId:bookingService.id,locationId:serviceLocation,serviceAddress:String(form.get('serviceAddress')||'').trim(),scheduledAt:new Date(String(form.get('scheduledAt'))).toISOString()});setBookingService(null);window.location.assign('/customer/bookings')}catch(failure){setBookingError(messageForError(failure))}finally{setSaving(false)}}
  return <><section className="customer-welcome"><div><span className="eyebrow">SERVICE CATALOGUE</span><h1>Find a service.</h1><p>Browse services that can be booked in your area.</p></div></section><section className="customer-catalogue-card"><LocationPicker value={serviceLocation} onChange={setServiceLocation}/><div className="customer-catalogue-toolbar"><label className="customer-service-search"><Search size={16}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search a service or category" aria-label="Search services"/></label><label className="customer-category-select"><span className="sr-only">Filter by category</span><select value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option>{categories.map(item=><option key={item} value={item}>{readable(item)}</option>)}</select></label></div>{!serviceLocation?<div className="customer-catalogue-empty"><MapPin size={19}/><b>Select your area first</b><span>Service results are filtered by actual coverage.</span></div>:error?<div className="customer-catalogue-empty">{error}</div>:loading?<CustomerServiceLoading/>:visible.length?<div className="customer-service-grid catalogue-grid">{visible.map(service=><ServiceCard key={service.id} service={service} onBook={()=>{setBookingError('');setBookingService(service)}}/>)}</div>:<div className="customer-catalogue-empty"><Search size={19}/><b>No services are available in this area</b><span>Try another location.</span></div>}</section>{bookingService&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setBookingService(null)}}><section className="status-dialog customer-booking-create" role="dialog" aria-modal="true" aria-labelledby="customer-booking-title"><div className="dialog-top"><span className="dialog-icon"><CalendarDays size={17}/></span><button className="icon-button" aria-label="Close" onClick={()=>setBookingService(null)}><X size={17}/></button></div><h2 id="customer-booking-title">Request {bookingService.name}</h2><p>Choose a time and enter the full address for the selected area.</p>{bookingError&&<div className="booking-dialog-error" role="alert">{bookingError}</div>}<form className="location-editor-form" onSubmit={createBooking}><label className="dialog-label">Service address<textarea name="serviceAddress" required minLength={5} maxLength={500} rows={3} placeholder="House, road, area and any directions"/></label><label className="dialog-label">Preferred visit time<input name="scheduledAt" type="datetime-local" required min={new Date(Date.now()+60000).toISOString().slice(0,16)}/></label><div className="dialog-actions"><button type="button" className="button button-quiet" onClick={()=>setBookingService(null)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving?'Sending request…':'Send booking request'}</button></div></form></section></div>}</>
}

const locationLevels: LocationLevel[] = ['COUNTRY','DIVISION','DISTRICT','UPAZILA_THANA','UNION_WARD','AREA_LOCALITY']
const locationLabels: Record<LocationLevel,string> = { COUNTRY:'Country', DIVISION:'Division', DISTRICT:'District', UPAZILA_THANA:'Upazila / Thana', UNION_WARD:'Union / Ward', AREA_LOCALITY:'Area / Locality' }
function LocationPicker({value,onChange}:{value:string;onChange:(value:string)=>void}) {
  const [path,setPath]=useState<PublicLocation[]>([])
  const [options,setOptions]=useState<Record<string,PublicLocation[]>>({})
  const [loading,setLoading]=useState(false)
  const [search,setSearch]=useState('')
  const selected=path.at(-1)
  useEffect(()=>{let live=true;setLoading(true);const level=locationLevels[path.length];if(!level){setLoading(false);return}api.get<PublicLocation[]>('/locations',{params:{level,...(path.length?{parentId:path[path.length-1].id}:{}),...(search.trim()?{q:search.trim()}: {})}}).then(({data})=>{if(live)setOptions(current=>({...current,[level]:data}))}).catch(()=>{if(live)setOptions(current=>({...current,[level]:[]}))}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[path,search])
  useEffect(()=>{if(!value)return;let live=true;api.get<PublicLocation[]>(`/locations/${value}/path`).then(async({data})=>{const lists:Record<string,PublicLocation[]>={};for(let index=0;index<data.length;index++){const level=locationLevels[index];const rows=await api.get<PublicLocation[]>('/locations',{params:{level,...(index?{parentId:data[index-1].id}:{})}});lists[level]=rows.data}if(live){setPath(data);setOptions(current=>({...current,...lists}))}}).catch(()=>undefined);return()=>{live=false}},[value])
  function choose(index:number,item:PublicLocation){const next=[...path.slice(0,index),item];setPath(next);onChange(item.id)}
  function chooseFromLevel(index:number,id:string){if(!id){const next=path.slice(0,index);setPath(next);onChange(next.at(-1)?.id||'');return}const item=(options[locationLevels[index]]||[]).find(row=>row.id===id);if(item)choose(index,item)}
  return <section className="customer-location-picker" aria-label="Choose a service location"><div className="customer-location-picker-head"><div><b>Service location</b><small>{selected?`${selected.name} · ${selected.serviceStatus==='ACTIVE'?'Services available':selected.serviceStatus==='COMING_SOON'?'Coming soon':'Not available'}`:'Choose an area to check coverage'}</small></div>{selected&&<button type="button" onClick={()=>{setPath([]);onChange('')}}>Clear</button>}</div><label className="customer-location-search"><Search size={14}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search locations" aria-label="Search locations"/></label><div className="customer-location-selects">{locationLevels.map((level,index)=>{if(index>path.length)return null;const current=path[index];const rows=options[level]||[];return <label key={level}><span>{locationLabels[level]}</span><select value={current?.id||''} disabled={loading&&rows.length===0} onChange={event=>chooseFromLevel(index,event.target.value)}><option value="">{loading&&index===path.length?'Loading…':`Select ${locationLabels[level].toLowerCase()}`}</option>{(current&&!rows.some(item=>item.id===current.id)?[current,...rows]:rows).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>})}</div></section>
}

function CustomerBookings(){const [rows,setRows]=useState<BookingView[]>([]);const [busy,setBusy]=useState(true);const [error,setError]=useState('');async function load(){setBusy(true);try{const{data}=await api.get<BookingView[]>('/bookings/mine');setRows(data);setError('')}catch(failure){setError(messageForError(failure))}finally{setBusy(false)}}useEffect(()=>{void load()},[]);async function transition(id:string,status:BookingStatus){const reason=status==='CANCELLED'?window.prompt('Why are you cancelling this booking?'):null;if(status==='CANCELLED'&&!reason?.trim())return;try{await api.patch(`/bookings/${id}/status`,{status,...(reason?{reason:reason.trim()}:{})});await load()}catch(failure){setError(messageForError(failure))}}return <section className="customer-bookings-page"><div className="customer-bookings-heading"><div><span className="eyebrow">YOUR SCHEDULE</span><h1>My bookings</h1><p>Follow each request from provider assignment through completion.</p></div><Link className="customer-primary-button" to="/customer/services">Find a service <ArrowRight size={15}/></Link></div>{error&&<div className="booking-dialog-error" role="alert">{error}</div>}{busy?<div className="customer-bookings-empty">Loading your bookings…</div>:rows.length?rows.map(booking=><article className="customer-booking-row" key={booking.id}><div className="customer-booking-row-main"><div><span className="eyebrow">{booking.bookingReference}</span><h2>{booking.serviceName||'Home service'}</h2><p>{booking.serviceAddress} · {new Date(booking.scheduledAt).toLocaleString('en-BD',{dateStyle:'medium',timeStyle:'short'})}</p></div><span className={`customer-booking-status status-${booking.status.toLowerCase()}`}>{booking.status.replaceAll('_',' ')}</span></div><div className="customer-booking-row-footer"><span>{booking.providerName?`Provider: ${booking.providerName}`:'Waiting for provider matching'}</span><div>{booking.status==='PROVIDER_ASSIGNED'&&<button className="button button-primary" onClick={()=>void transition(booking.id,'CONFIRMED')}>Confirm provider</button>}{booking.status==='COMPLETED'&&<button className="button button-primary" onClick={()=>void transition(booking.id,'CUSTOMER_CONFIRMED')}>Confirm completion</button>}{['PENDING','CONFIRMED'].includes(booking.status)&&<button className="button button-quiet" onClick={()=>void transition(booking.id,'CANCELLED')}>Cancel booking</button>}</div></div></article>):<div className="customer-bookings-empty"><CalendarDays size={22}/><b>No bookings yet</b><span>Service requests and their progress will appear here.</span><Link className="customer-primary-button" to="/customer/services">Explore services <ArrowRight size={15}/></Link></div>}</section>}

function CustomerSummary({label,value,note,icon,tone}:{label:string;value:string;note:string;icon:ReactNode;tone:string}){return <article className="customer-summary-card"><span className={`customer-summary-icon ${tone}`}>{icon}</span><span className="customer-summary-label">{label}</span><b>{value}</b><small>{note}</small></article>}
function ServiceCard({ service, onBook }: { service: Service; onBook?: () => void }) {
  const hasDetails = Boolean(service.includedTasks?.length || service.excludedTasks?.length || service.requirements?.length || service.warrantyEligible)
  return <article className="customer-service-card">
    <div className="customer-service-art"><span><Wrench size={20}/></span><small>{readable(service.categorySlug)}</small></div>
    <div className="customer-service-copy">
      <h3>{service.name}</h3><p>{service.description}</p>
      <div className="customer-service-meta"><span>{service.startingPrice == null ? 'Price on request' : `From ৳${Number(service.startingPrice).toLocaleString('en-BD')}`}</span>{service.estimatedMinutes && <span><Clock3 size={12}/>{service.estimatedMinutes} min</span>}</div>
      {service.warrantyEligible && <span className="customer-service-warranty"><BadgeCheck size={12}/>{service.warrantyDurationDays ? `${service.warrantyDurationDays}-day warranty` : 'Warranty covered'}</span>}
      {hasDetails && <details className="customer-service-details"><summary>Service details</summary>
        {service.warrantyEligible && service.warrantyTerms && <section><b>Warranty terms</b><p>{service.warrantyTerms}</p></section>}
        {Boolean(service.includedTasks?.length) && <section><b>Included</b><ul>{service.includedTasks?.map((task,index)=><li key={`included-${index}`}>{task}</li>)}</ul></section>}
        {Boolean(service.excludedTasks?.length) && <section><b>Not included</b><ul>{service.excludedTasks?.map((task,index)=><li key={`excluded-${index}`}>{task}</li>)}</ul></section>}
        {Boolean(service.requirements?.length) && <section><b>Before the visit</b><ul>{service.requirements?.map((item,index)=><li key={`requirement-${index}`}>{item}</li>)}</ul></section>}
      </details>}
      <button className="customer-service-cta" disabled={!onBook} onClick={onBook}>{onBook ? 'Request this service' : 'Choose an available location first'}</button>
    </div>
  </article>
}
function CustomerServiceLoading(){return <div className="customer-service-loading"><span className="spinner"/>Loading available services…</div>}
function initials(name:string){return name.split(' ').filter(Boolean).slice(0,2).map(part=>part[0]).join('').toUpperCase()}
function readable(value:string){return value.toLowerCase().replaceAll('_',' ').replace(/\b\w/g,letter=>letter.toUpperCase())}
