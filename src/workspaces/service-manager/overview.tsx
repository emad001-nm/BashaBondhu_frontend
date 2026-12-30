import { useEffect, useState } from 'react'
import { Activity, ArrowRight, CalendarDays, CircleCheck, CircleDollarSign, Clock3, MapPinned, RefreshCw, ShieldAlert, Star, Users } from 'lucide-react'
import { api, cachedGet, messageForError, readCachedSync } from '../../api'
import './overview.css'

type OverviewData = {
  assignedDivisions: string[]
  assignedCategories: string[]
  totalBookings: number
  pendingBookings: number
  activeBookings: number
  completedBookings: number
  cancelledBookings: number
  activeProviders: number
  pendingProviderVerification: number
  totalCustomers: number
  openComplaints: number
  averageCustomerRating: number
  bookingTrend: { month: string; label: string; bookings: number }[]
  divisionDemand: Record<string, number>
  categoryDemand: Record<string, number>
  providerPerformance: { providerName: string; completedJobs: number; averageRating: number }[]
  cancellationRatePercent: number
  activeServiceAreas: number
}

export default function ServiceManagerOverview({ user, onNavigate }: { user: { fullName: string }; onNavigate: (key: string) => void }) {
  const [data, setData] = useState<OverviewData | null>(() => readCachedSync<OverviewData>('/service-manager/overview'))
  const [busy, setBusy] = useState(() => !readCachedSync<OverviewData>('/service-manager/overview'))
  const [error, setError] = useState('')
  async function load(force = false) {
    if (force || !data) setBusy(true)
    try {
      const response = force
        ? await api.get<OverviewData>('/service-manager/overview')
        : await cachedGet<OverviewData>('/service-manager/overview', undefined, 30_000)
      setData(response.data); setError('')
    }
    catch (failure) { if (!data || force) setError(messageForError(failure)) }
    finally { setBusy(false) }
  }
  useEffect(() => { void load(false) }, [])
  const cards = data ? [
    { label: 'Total bookings', value: data.totalBookings, icon: <CalendarDays/>, tone: 'blue' },
    { label: 'Pending bookings', value: data.pendingBookings, icon: <Clock3/>, tone: 'amber' },
    { label: 'Active bookings', value: data.activeBookings, icon: <Activity/>, tone: 'teal' },
    { label: 'Completed bookings', value: data.completedBookings, icon: <CircleCheck/>, tone: 'green' },
    { label: 'Cancelled bookings', value: data.cancelledBookings, icon: <ShieldAlert/>, tone: 'rose' },
    { label: 'Active providers', value: data.activeProviders, icon: <Users/>, tone: 'blue' },
    { label: 'Provider verification', value: data.pendingProviderVerification, icon: <Clock3/>, tone: 'amber' },
    { label: 'Customers in scope', value: data.totalCustomers, icon: <Users/>, tone: 'violet' },
    { label: 'Open complaints', value: data.openComplaints, icon: <ShieldAlert/>, tone: 'rose' },
  ] : []
  const maxTrend = Math.max(1, ...(data?.bookingTrend.map(item => item.bookings) ?? [0]))
  const categoryRows = Object.entries(data?.categoryDemand ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const maxCategory = Math.max(1, ...categoryRows.map(([, count]) => count))
  const divisionRows = Object.entries(data?.divisionDemand ?? {}).sort((a, b) => b[1] - a[1])
  const maxDivision = Math.max(1, ...divisionRows.map(([, count]) => count))

  return <section className="manager-overview">
    <header className="manager-overview-heading">
      <div><span className="eyebrow">SERVICE MANAGER / OVERVIEW</span><h1>Good to see you, {user.fullName.split(' ')[0]}.</h1><p>Here is the latest activity across your assigned service scope.</p></div>
      <button className="button button-quiet" onClick={() => void load(true)} disabled={busy}><RefreshCw size={14}/>{busy ? 'Updating…' : 'Refresh'}</button>
    </header>
    {error && <div className="manager-overview-error" role="alert">{error}<button onClick={() => void load(true)}>Try again</button></div>}
    <div className="manager-scope-strip"><span className="manager-scope-icon"><MapPinned size={17}/></span><div className="manager-scope-copy"><b>Assigned service scope</b>{data ? <div className="manager-scope-tags"><span title={data.assignedDivisions.join(', ')}>{data.assignedDivisions.length} {data.assignedDivisions.length === 1 ? 'division' : 'divisions'}</span><span title={data.assignedCategories.join(', ')}>{data.assignedCategories.length} {data.assignedCategories.length === 1 ? 'category' : 'categories'}</span><span>{data.activeServiceAreas} active {data.activeServiceAreas === 1 ? 'area' : 'areas'}</span></div> : <small>Loading assigned regions and categories…</small>}</div></div>
    <section className="manager-section"><header><div><h2>Operations at a glance</h2><p>Bookings, people and service issues in your scope.</p></div><span className="manager-live"><i/>CONNECTED DATA</span></header>
      <div className="manager-metric-grid">{cards.map(card => <article className="manager-metric-card" key={card.label}><span className={`manager-metric-icon ${card.tone}`}>{card.icon}</span><div><small>{card.label}</small><strong>{busy ? '—' : card.value.toLocaleString('en-BD')}</strong></div></article>)}</div>
    </section>
    <section className="manager-chart-grid">
      <article className="manager-panel manager-booking-trend"><header><div><h2>Booking activity</h2><p>Bookings created in the last six months.</p></div><CalendarDays size={17}/></header>{data?.bookingTrend.length ? <div className="manager-month-bars">{data.bookingTrend.map(item => <div key={item.month}><span>{item.label}</span><i><b style={{ width: `${Math.max(item.bookings ? 5 : 0, item.bookings / maxTrend * 100)}%` }}/></i><strong>{item.bookings}</strong></div>)}</div> : <div className="manager-chart-empty">{busy ? 'Loading booking activity…' : 'Booking activity will appear when records are available.'}</div>}</article>
      <article className="manager-panel"><header><div><h2>Service category demand</h2><p>Bookings by assigned category.</p></div><Activity size={17}/></header>{categoryRows.length ? <div className="manager-rank-list">{categoryRows.map(([name, count]) => <div key={name}><span>{name}</span><i><b style={{ width: `${count / maxCategory * 100}%` }}/></i><strong>{count}</strong></div>)}</div> : <div className="manager-chart-empty">{busy ? 'Loading category demand…' : 'No category demand to show yet.'}</div>}</article>
      <article className="manager-panel"><header><div><h2>Division demand</h2><p>Current bookings across assigned divisions.</p></div><MapPinned size={17}/></header>{divisionRows.length ? <div className="manager-rank-list">{divisionRows.map(([name, count]) => <div key={name}><span>{name}</span><i><b style={{ width: `${count / maxDivision * 100}%` }}/></i><strong>{count}</strong></div>)}</div> : <div className="manager-chart-empty">{busy ? 'Loading regional demand…' : 'No divisions are assigned to this account.'}</div>}</article>
      <article className="manager-panel"><header><div><h2>Provider performance</h2><p>Completed jobs and customer ratings.</p></div><Star size={17}/></header>{data?.providerPerformance.length ? <div className="manager-provider-list">{data.providerPerformance.map((provider, index) => <div key={`${provider.providerName}-${index}`}><span className="manager-provider-initials">{provider.providerName.split(' ').slice(0, 2).map(part => part[0]).join('').toUpperCase()}</span><b>{provider.providerName}<small>{provider.completedJobs} completed jobs</small></b><strong><Star size={13}/>{provider.averageRating.toFixed(1)}</strong></div>)}</div> : <div className="manager-chart-empty">{busy ? 'Loading provider performance…' : 'Provider performance will appear when completed jobs and reviews are recorded.'}</div>}</article>
      <article className="manager-panel manager-quality-panel"><header><div><h2>Service quality</h2><p>Customer experience and booking outcomes.</p></div><CircleDollarSign size={17}/></header><div className="manager-quality-stats"><div><span><Star size={15}/></span><small>Average customer rating</small><strong>{busy ? '—' : data?.averageCustomerRating.toFixed(1)}<em> / 5</em></strong></div><div><span><ShieldAlert size={15}/></span><small>Booking cancellation rate</small><strong>{busy ? '—' : `${data?.cancellationRatePercent.toFixed(1)}%`}</strong></div></div><p className="manager-quality-footnote">Rating uses published customer reviews. Cancellation rate is cancelled bookings divided by bookings in your assigned scope.</p></article>
    </section>
    <section className="manager-quick-actions"><div><span className="eyebrow">SHORTCUTS</span><b>Pick up where you left off</b></div>{[['bookings','Review bookings'],['providers','Manage providers'],['complaints','Open complaints'],['revenue','View reports']].map(([key, label]) => <button key={key} onClick={() => onNavigate(key)}><span>{label}</span><ArrowRight size={15}/></button>)}</section>
  </section>
}
