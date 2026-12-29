import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { AlertTriangle, ArrowRight, CalendarClock, ChevronDown, ChevronLeft, ChevronRight, Clock3, Eye, FileClock, MessageSquareText, Search, Shield, UserRound, Wrench, X } from 'lucide-react'
import { api, messageForError, type AdminBooking, type BookingAdminNote, type BookingDashboard, type BookingStatus, type BookingStatusHistory, type LocationRecord, type ManagedService, type Page } from '../../api'

const statuses: BookingStatus[] = ['PENDING', 'CONFIRMED', 'PROVIDER_ASSIGNED', 'PROVIDER_ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'CUSTOMER_CONFIRMED', 'CLOSED', 'CANCELLED', 'REJECTED', 'EXPIRED', 'DISPUTED', 'ACTIVE']
const statusLabel: Record<BookingStatus, string> = { PENDING: 'Pending', CONFIRMED: 'Confirmed', PROVIDER_ASSIGNED: 'Provider assigned', PROVIDER_ON_THE_WAY: 'Provider on the way', ARRIVED: 'Arrived', IN_PROGRESS: 'In progress', COMPLETED: 'Completed', CUSTOMER_CONFIRMED: 'Customer confirmed', CLOSED: 'Closed', CANCELLED: 'Cancelled', REJECTED: 'Rejected', EXPIRED: 'Expired', DISPUTED: 'Disputed', ACTIVE: 'In progress' }
const money = (value: number) => `৳${Number(value).toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const dateTime = (value: string) => new Date(value).toLocaleString('en-BD', { dateStyle: 'medium', timeStyle: 'short' })

export default function BookingManagementPage() {
  const [data, setData] = useState<Page<AdminBooking> | null>(null)
  const [summary, setSummary] = useState<BookingDashboard | null>(null)
  const [locations, setLocations] = useState<LocationRecord[]>([])
  const [services, setServices] = useState<ManagedService[]>([])
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [draftFilters, setDraftFilters] = useState({ reference: '', customer: '', provider: '', locationId: '', serviceId: '', status: '', delayed: false })
  const [filters, setFilters] = useState(draftFilters)
  const [selected, setSelected] = useState<AdminBooking | null>(null)
  const [override, setOverride] = useState<AdminBooking | null>(null)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const params = { ...filters, reference: filters.reference || undefined, customer: filters.customer || undefined, provider: filters.provider || undefined, locationId: filters.locationId || undefined, serviceId: filters.serviceId || undefined, status: filters.status || undefined, delayed: filters.delayed || undefined, page, size: 20 }
      const { data: rows } = await api.get<Page<AdminBooking>>('/admin/bookings', { params })
      setData(rows)
    } catch (failure) { setError(messageForError(failure)) }
    finally { setLoading(false) }
  }, [filters, page])
  useEffect(() => { void load() }, [load])
  const loadSummary = useCallback(async () => {
    try { const { data: totals } = await api.get<BookingDashboard>('/admin/bookings/summary'); setSummary(totals) }
    catch { /* Keep booking rows available if the metrics request fails. */ }
  }, [])
  useEffect(() => { void loadSummary() }, [loadSummary])
  useEffect(() => {
    api.get<LocationRecord[]>('/admin/locations').then(({ data: rows }) => setLocations(rows.filter(location => location.active))).catch(() => setLocations([]))
    api.get<Page<ManagedService>>('/admin/services', { params: { size: 100 } }).then(({ data: result }) => setServices(result.content)).catch(() => setServices([]))
  }, [])
  function notify(message: string) { setToast(message); window.setTimeout(() => setToast(''), 3500) }
  function applyFilters(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setPage(0); setFilters({ ...draftFilters }) }

  async function saveOverride(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!override) return
    const form = new FormData(event.currentTarget)
    try {
      await api.patch(`/admin/bookings/${override.id}/status`, { status: String(form.get('status')), reason: String(form.get('reason') || '').trim() })
      setOverride(null); notify('Booking status updated. The override was added to the audit history.'); await Promise.all([load(), loadSummary()])
      if (selected?.id === override.id) setSelected({ ...selected, status: String(form.get('status')) as BookingStatus })
    } catch (failure) { setError(messageForError(failure)) }
  }

  return <main className="page-content booking-admin-page">
    <div className="page-heading booking-heading"><div><span className="eyebrow">OPERATIONS</span><h1>Booking management</h1><p>Review appointments, resolve exceptions and keep every administrative change traceable.</p></div><span className="total-chip"><CalendarClock size={15}/>{summary?.total ?? 0} bookings</span></div>
    <section className="booking-metrics"><BookingMetric label="Pending" value={summary?.pending ?? 0} tone="amber"/><BookingMetric label="Confirmed" value={summary?.confirmed ?? 0} tone="blue"/><BookingMetric label="In progress" value={summary?.active ?? 0} tone="teal"/><BookingMetric label="Delayed" value={summary?.delayed ?? 0} tone="red"/><BookingMetric label="Disputed" value={summary?.disputed ?? 0} tone="violet"/></section>
    <section className="users-panel booking-panel">
      <form className="booking-filters" onSubmit={applyFilters}>
        <label className="search-form booking-reference-search"><Search size={16}/><input value={draftFilters.reference} onChange={event => setDraftFilters(current => ({ ...current, reference: event.target.value }))} placeholder="Booking reference" aria-label="Search booking reference"/><button>Search</button></label>
        <label className="booking-filter-field"><span className="sr-only">Location</span><select value={draftFilters.locationId} onChange={event => setDraftFilters(current => ({ ...current, locationId: event.target.value }))}><option value="">All locations</option>{locations.map(location => <option key={location.id} value={location.id}>{location.name} · {location.code}</option>)}</select><ChevronDown size={13}/></label>
        <label className="booking-filter-field"><span className="sr-only">Service</span><select value={draftFilters.serviceId} onChange={event => setDraftFilters(current => ({ ...current, serviceId: event.target.value }))}><option value="">All services</option>{services.map(service => <option key={service.id} value={service.id}>{service.name}</option>)}</select><ChevronDown size={13}/></label>
        <label className="booking-filter-field"><span className="sr-only">Status</span><select value={draftFilters.status} onChange={event => setDraftFilters(current => ({ ...current, status: event.target.value }))}><option value="">All statuses</option>{statuses.map(status => <option key={status} value={status}>{statusLabel[status]}</option>)}</select><ChevronDown size={13}/></label>
        <label className="booking-party-filter"><UserRound size={14}/><input value={draftFilters.customer} onChange={event => setDraftFilters(current => ({ ...current, customer: event.target.value }))} placeholder="Customer name or email" aria-label="Filter by customer"/></label>
        <label className="booking-party-filter"><Wrench size={14}/><input value={draftFilters.provider} onChange={event => setDraftFilters(current => ({ ...current, provider: event.target.value }))} placeholder="Provider name or email" aria-label="Filter by provider"/></label>
        <label className="booking-delayed-filter"><input type="checkbox" checked={draftFilters.delayed} onChange={event => setDraftFilters(current => ({ ...current, delayed: event.target.checked }))}/><AlertTriangle size={14}/>Delayed only</label>
        <button type="submit" className="button button-primary booking-apply-button">Apply filters</button>
      </form>
      {error && <div className="location-error" role="alert">{error}<button className="button button-quiet" onClick={() => void load()}>Retry</button></div>}
      <div className="table-wrap"><table className="users-table booking-table"><thead><tr><th>BOOKING</th><th>CUSTOMER / PROVIDER</th><th>SERVICE & LOCATION</th><th>SCHEDULED</th><th>VALUE</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>
        {loading ? <tr className="loading-row"><td colSpan={7}><span/><span/><span/><span/></td></tr> : data?.content.length ? data.content.map(booking => <tr className="user-row" key={booking.id}>
          <td><button className="booking-reference-button" onClick={() => setSelected(booking)}><b>{booking.bookingReference}</b><small>Created {new Date(booking.createdAt).toLocaleDateString('en-BD')}</small></button></td>
          <td><div className="booking-party-cell"><b>{booking.customerName ?? 'Customer record unavailable'}</b><small>{booking.providerName ? `Provider · ${booking.providerName}` : 'Provider not assigned'}</small></div></td>
          <td><div className="booking-service-cell"><b>{booking.serviceName ?? 'Service unavailable'}</b><small>{booking.locationName ?? 'Location unavailable'}</small></div></td>
          <td><span className="booking-date-cell"><Clock3 size={13}/>{dateTime(booking.scheduledAt)}</span>{booking.delayed && <small className="booking-delayed-pill"><AlertTriangle size={12}/>Delayed</small>}</td>
          <td><b className="booking-value-cell">{money(booking.bookingValue)}</b></td>
          <td><span className={`booking-status status-${booking.status.toLowerCase()}`}><i/>{statusLabel[booking.status]}</span></td>
          <td><div className="booking-row-actions"><button className="button button-quiet" onClick={() => setSelected(booking)}>Details</button><button className="manager-icon-action" title="Administrative status override" aria-label={`Override ${booking.bookingReference} status`} onClick={() => setOverride(booking)}><Shield size={14}/></button></div></td>
        </tr>) : <tr className="empty-row"><td colSpan={7}><div className="empty-state"><span className="empty-icon"><CalendarClock size={18}/></span><b>{summary?.total ? 'No bookings match these filters' : 'No bookings have been recorded yet'}</b><p>{summary?.total ? 'Adjust the reference, people, location, service or status filters.' : 'Bookings will appear here after the booking flow starts creating records.'}</p>{summary?.total ? <button className="button button-quiet" onClick={() => { const cleared = { reference: '', customer: '', provider: '', locationId: '', serviceId: '', status: '', delayed: false }; setDraftFilters(cleared); setFilters(cleared) }}>Clear filters</button> : null}</div></td></tr>}
      </tbody></table></div><div className="table-footer"><span>{data?.totalElements ?? 0} booking records</span><div className="pagination"><button aria-label="Previous page" disabled={!data || data.first} onClick={() => setPage(value => Math.max(0, value - 1))}><ChevronLeft size={15}/></button><span>Page {data ? data.number + 1 : 0} of {data?.totalPages ?? 0}</span><button aria-label="Next page" disabled={!data || data.last} onClick={() => setPage(value => value + 1)}><ChevronRight size={15}/></button></div></div>
    </section><div className="table-footnote"><Shield size={15}/>Administrative overrides require a reason and are recorded in <a href="/admin/audit">Audit history <ArrowRight size={13}/></a></div>
    {selected && <BookingDetailDialog booking={selected} onClose={() => setSelected(null)} onOverride={() => setOverride(selected)}/>}
    {override && <BookingOverrideDialog booking={override} onClose={() => setOverride(null)} onSave={saveOverride}/>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </main>
}

function BookingMetric({ label, value, tone }: { label: string; value: number; tone: string }) { return <article className={`booking-metric tone-${tone}`}><span><CalendarClock size={15}/></span><div><small>{label}</small><b>{value.toLocaleString()}</b></div></article> }

function BookingDetailDialog({ booking, onClose, onOverride }: { booking: AdminBooking; onClose: () => void; onOverride: () => void }) {
  const [history, setHistory] = useState<BookingStatusHistory[]>([])
  const [notes, setNotes] = useState<BookingAdminNote[]>([])
  const [evidence, setEvidence] = useState<Array<{ id:string; stage:'BEFORE_SERVICE'|'AFTER_SERVICE'; filename:string; contentType:string; sizeBytes:number; uploadedAt:string }>>([])
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(async () => { setLoading(true); try { const [events, comments, files] = await Promise.all([api.get<BookingStatusHistory[]>(`/admin/bookings/${booking.id}/status-history`), api.get<BookingAdminNote[]>(`/admin/bookings/${booking.id}/notes`), api.get<typeof evidence>(`/admin/bookings/${booking.id}/evidence`)]); setHistory(events.data); setNotes(comments.data); setEvidence(files.data) } catch (failure) { setError(messageForError(failure)) } finally { setLoading(false) } }, [booking.id])
  useEffect(() => { void load() }, [load])
  async function preview(fileId:string){setError('');try{const {data}=await api.get<Blob>(`/admin/bookings/evidence/${fileId}/preview`,{responseType:'blob'});const url=URL.createObjectURL(data);window.open(url,'_blank','noopener,noreferrer');window.setTimeout(()=>URL.revokeObjectURL(url),60_000)}catch(failure){setError(messageForError(failure))}}
  async function addNote(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!note.trim()) return; setSaving(true); setError(''); try { const { data } = await api.post<BookingAdminNote>(`/admin/bookings/${booking.id}/notes`, { note: note.trim() }); setNotes(current => [data, ...current]); setNote('') } catch (failure) { setError(messageForError(failure)) } finally { setSaving(false) } }
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="status-dialog booking-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-detail-title"><div className="dialog-top"><span className="dialog-icon"><FileClock size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div><div className="booking-detail-heading"><div><span className="eyebrow">BOOKING RECORD</span><h2 id="booking-detail-title">{booking.bookingReference}</h2></div><span className={`booking-status status-${booking.status.toLowerCase()}`}><i/>{statusLabel[booking.status]}</span></div><div className="booking-detail-grid"><Info label="Service" value={booking.serviceName ?? 'Unavailable'}/><Info label="Location" value={booking.locationName ?? 'Unavailable'}/><Info label="Scheduled" value={dateTime(booking.scheduledAt)}/><Info label="Booking value" value={money(booking.bookingValue)}/><Info label="Customer" value={`${booking.customerName ?? 'Unavailable'}${booking.customerEmail ? ` · ${booking.customerEmail}` : ''}`}/><Info label="Provider" value={booking.providerName ? `${booking.providerName}${booking.providerEmail ? ` · ${booking.providerEmail}` : ''}` : 'Not assigned'}/><Info label="Service address" value={booking.serviceAddress}/></div>
    <div className="booking-detail-section"><div className="booking-detail-section-head"><h3>Before and after evidence</h3><Shield size={14}/></div>{loading?<div className="booking-detail-empty">Loading evidence records…</div>:evidence.length?<div className="booking-evidence-list">{evidence.map(file=><article key={file.id}><div><b>{file.stage==='BEFORE_SERVICE'?'Before service':'After service'}</b><small>{file.filename} · {(file.sizeBytes/1024).toFixed(0)} KB · {dateTime(file.uploadedAt)}</small></div><button className="button button-quiet" onClick={()=>void preview(file.id)}><Eye size={13}/>Preview</button></article>)}</div>:<div className="booking-detail-empty">No service evidence has been uploaded for this booking.</div>}</div>
    {booking.cancellationReason && <div className="booking-reason-box"><b>Cancellation reason</b><p>{booking.cancellationReason}</p></div>}{booking.disputeSummary && <div className="booking-reason-box dispute"><b>Dispute summary</b><p>{booking.disputeSummary}</p></div>}
    <div className="booking-detail-section"><div className="booking-detail-section-head"><h3>Status history</h3><button className="button button-quiet" onClick={onOverride}><Shield size={13}/> Override</button></div>{error && <div className="booking-dialog-error">{error}</div>}{loading ? <div className="booking-detail-empty">Loading booking history…</div> : history.length ? <div className="booking-timeline">{history.map(event => <article key={event.id}><span className="booking-timeline-dot"/><div><b>{event.previousStatus ? `${statusLabel[event.previousStatus]} → ` : ''}{statusLabel[event.newStatus]}</b><small>{event.reason}</small><time>{dateTime(event.occurredAt)} · {event.source === 'ADMIN_OVERRIDE' ? 'Admin override' : 'System update'}</time></div></article>)}</div> : <div className="booking-detail-empty">No status changes have been recorded.</div>}</div>
    <div className="booking-detail-section"><div className="booking-detail-section-head"><h3>Investigation notes</h3><MessageSquareText size={15}/></div><form className="booking-note-form" onSubmit={addNote}><textarea value={note} onChange={event => setNote(event.target.value)} maxLength={2000} rows={2} placeholder="Record a finding or follow-up for this booking"/><button className="button button-primary" disabled={!note.trim() || saving}>{saving ? 'Saving…' : 'Add note'}</button></form>{notes.map(item => <article className="booking-note-item" key={item.id}><b>{item.authorName ?? 'Administrator'}</b><time>{dateTime(item.createdAt)}</time><p>{item.note}</p></article>)}</div>
    </section></div>
}

function BookingOverrideDialog({ booking, onClose, onSave }: { booking: AdminBooking; onClose: () => void; onSave: (event: FormEvent<HTMLFormElement>) => void }) { return <div className="modal-backdrop booking-override-layer" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="status-dialog booking-override-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-override-title"><div className="dialog-top"><span className="dialog-icon"><Shield size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div><h2 id="booking-override-title">Administrative override</h2><p>{booking.bookingReference} · {statusLabel[booking.status]}</p><div className="booking-override-warning"><AlertTriangle size={15}/>This action changes the booking lifecycle and is permanently recorded with your reason.</div><form className="booking-override-form" onSubmit={onSave}><label className="dialog-label">New booking status<select name="status" defaultValue={booking.status}>{statuses.filter(status => status !== booking.status).map(status => <option key={status} value={status}>{statusLabel[status]}</option>)}</select></label><label className="dialog-label">Reason for override<textarea name="reason" rows={3} maxLength={500} minLength={3} required placeholder="Explain the decision and reference any evidence reviewed"/></label><div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary">Record override</button></div></form></section></div> }
function Info({ label, value }: { label: string; value: string }) { return <div className="booking-info"><small>{label}</small><b>{value}</b></div> }
