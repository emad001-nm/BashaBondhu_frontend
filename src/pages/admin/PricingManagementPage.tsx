import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, BadgeCheck, CalendarClock, ChevronDown, ChevronLeft, ChevronRight, Clock3, History, MapPin, Plus, Search, Shield, Trash2, X } from 'lucide-react'
import { api, messageForError, type LocationRecord, type Page, type PricingAdjustmentMode, type PricingServiceSummary, type PricingVersion } from '../../api'

type RegionalDraft = { locationId: string; mode: PricingAdjustmentMode; value: string; note: string }
const money = (value: number | null | undefined) => value == null ? '—' : `৳${Number(value).toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const dateOnly = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const localDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('en-BD', { day: 'numeric', month: 'short', year: 'numeric' })
const levelName: Record<LocationRecord['level'], string> = { COUNTRY: 'Country', DIVISION: 'Division', DISTRICT: 'District', UPAZILA_THANA: 'Upazila / Thana', UNION_WARD: 'Union / Ward', AREA_LOCALITY: 'Area / Locality' }

export default function PricingManagementPage() {
  const [data, setData] = useState<Page<PricingServiceSummary> | null>(null)
  const [locations, setLocations] = useState<LocationRecord[]>([])
  const [queryText, setQueryText] = useState('')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState('')
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<PricingServiceSummary | null>(null)
  const [historyService, setHistoryService] = useState<PricingServiceSummary | null>(null)
  const [versions, setVersions] = useState<PricingVersion[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const { data: result } = await api.get<Page<PricingServiceSummary>>('/admin/pricing', { params: { q: query || undefined, active: active === '' ? undefined : active === 'true', page, size: 20 } })
      setData(result)
    } catch (failure) { setError(messageForError(failure)) }
    finally { setLoading(false) }
  }, [query, active, page])
  useEffect(() => { void load() }, [load])
  useEffect(() => { api.get<LocationRecord[]>('/admin/locations').then(({ data: rows }) => setLocations(rows.filter(item => item.active))).catch(() => setLocations([])) }, [])

  function notify(message: string) { setToast(message); window.setTimeout(() => setToast(''), 3500) }
  async function openHistory(service: PricingServiceSummary) {
    setHistoryService(service); setHistoryLoading(true)
    try { const { data: result } = await api.get<Page<PricingVersion>>(`/admin/pricing/${service.id}/history`, { params: { size: 100 } }); setVersions(result.content) }
    catch (failure) { setError(messageForError(failure)); setVersions([]) }
    finally { setHistoryLoading(false) }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editor) return
    const form = new FormData(event.currentTarget)
    try {
    const charges = String(form.get('additionalCharges') || '').split('\n').map(line => line.trim()).filter(Boolean).map((line, index) => {
      const divider = line.lastIndexOf('|')
      if (divider < 1) throw new Error(`Additional charge line ${index + 1} must use: Name | Amount`)
      return { name: line.slice(0, divider).trim(), amount: Number(line.slice(divider + 1).trim()) }
    })
    const regionalAdjustments = (form.getAll('regionLocation') as string[]).flatMap((locationId, index) => locationId ? [{ locationId, mode: (form.getAll('regionMode')[index] as PricingAdjustmentMode), value: Number(form.getAll('regionValue')[index]), note: String(form.getAll('regionNote')[index] || '').trim() || null }] : [])
      await api.post(`/admin/pricing/${editor.id}/versions`, {
        effectiveFrom: String(form.get('effectiveFrom')),
        defaultPrice: Number(form.get('defaultPrice')),
        minimumPrice: Number(form.get('minimumPrice')),
        startingPrice: form.get('startingPrice') ? Number(form.get('startingPrice')) : null,
        inspectionFee: form.get('inspectionFee') ? Number(form.get('inspectionFee')) : null,
        additionalCharges: charges,
        regionalAdjustments,
        reason: String(form.get('reason') || '').trim(),
      })
      setEditor(null); notify('Pricing version saved with an audit record.'); await load()
    } catch (failure) { setError(failure instanceof Error ? failure.message : messageForError(failure)) }
  }

  const currentCount = data?.content.filter(service => service.currentVersion).length ?? 0
  const scheduledCount = data?.content.filter(service => service.nextVersion).length ?? 0
  return <main className="page-content pricing-admin-page">
    <div className="page-heading pricing-heading"><div><span className="eyebrow">MARKETPLACE OPERATIONS</span><h1>Pricing management</h1><p>Set service prices and schedule changes with a clear record of who changed what and when.</p></div><span className="total-chip"><BadgeCheck size={15}/>{data?.totalElements ?? 0} services</span></div>
    <section className="pricing-guidance"><span><CalendarClock size={18}/></span><div><b>Prices take effect on the date you choose.</b><p>Previous versions stay in history. Future-dated changes appear as scheduled until their effective date.</p></div></section>
    <section className="pricing-summary-grid"><Summary label="Priced on this page" value={currentCount} note="Visible services with an effective price" tone="teal"/><Summary label="Scheduled on this page" value={scheduledCount} note="Visible services with a future change" tone="blue"/><Summary label="Pricing currency" value="BDT" note="Bangladesh taka" tone="amber"/></section>
    <section className="users-panel pricing-panel"><div className="users-toolbar pricing-toolbar"><form className="search-form" onSubmit={event => { event.preventDefault(); setPage(0); setQuery(queryText.trim()) }}><Search size={16}/><input aria-label="Search services for pricing" placeholder="Search service or category" value={queryText} onChange={event => setQueryText(event.target.value)}/><button>Search</button></form><label className="pricing-status-filter"><span className="sr-only">Service status</span><select value={active} onChange={event => { setActive(event.target.value); setPage(0) }}><option value="">All services</option><option value="true">Active services</option><option value="false">Inactive services</option></select><ChevronDown size={14}/></label></div>
      {error && <div className="location-error" role="alert">{error}<button className="button button-quiet" onClick={() => void load()}>Retry</button></div>}
      <div className="table-wrap"><table className="users-table pricing-table"><thead><tr><th>SERVICE</th><th>DEFAULT / MINIMUM</th><th>STARTING / INSPECTION</th><th>EFFECTIVE</th><th>REGIONAL RULES</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>
        {loading ? <tr className="loading-row"><td colSpan={7}><span/><span/><span/><span/></td></tr> : data?.content.length ? data.content.map(service => <tr className="user-row" key={service.id}>
          <td><div className="pricing-service-cell"><span className="pricing-service-icon"><MapPin size={15}/></span><span><b>{service.name}</b><small>{service.categorySlug.replaceAll('-', ' ')}</small></span></div></td>
          <td><b className="pricing-primary-value">{money(service.currentVersion?.defaultPrice)}</b><small className="pricing-secondary-value">Minimum {money(service.currentVersion?.minimumPrice)}</small></td>
          <td><span className="pricing-primary-value">{money(service.currentVersion?.startingPrice)}</span><small className="pricing-secondary-value">Inspection {money(service.currentVersion?.inspectionFee)}</small></td>
          <td>{service.currentVersion ? <span className="pricing-date"><CalendarClock size={13}/>{localDate(service.currentVersion.effectiveFrom)}</span> : <span className="pricing-empty">Not configured</span>}{service.nextVersion && <small className="pricing-scheduled">Next · {localDate(service.nextVersion.effectiveFrom)}</small>}</td>
          <td><span className="pricing-region-count">{service.currentVersion?.regionalAdjustments.length ?? 0} locations</span><small className="pricing-secondary-value">{service.currentVersion?.additionalCharges.length ?? 0} added charges</small></td>
          <td><span className={`status-pill ${service.active ? 'active' : 'inactive'}`}><i/>{service.active ? 'Active' : 'Inactive'}</span></td>
          <td><div className="pricing-actions"><button className="button button-quiet" onClick={() => setEditor(service)}>{service.currentVersion || service.nextVersion ? 'Set new price' : 'Set price'}</button><button className="manager-icon-action" title="Pricing history" aria-label={`Pricing history for ${service.name}`} onClick={() => void openHistory(service)}><History size={15}/></button></div></td>
        </tr>) : <tr className="empty-row"><td colSpan={7}><div className="empty-state"><span className="empty-icon"><CalendarClock size={18}/></span><b>No services found</b><p>Adjust the search or service status filter.</p><button className="button button-quiet" onClick={() => { setQuery(''); setQueryText(''); setActive('') }}>Clear filters</button></div></td></tr>}
      </tbody></table></div><div className="table-footer"><span>{data?.totalElements ?? 0} service records · {currentCount} currently priced on this page</span><div className="pagination"><button aria-label="Previous page" disabled={!data || data.first} onClick={() => setPage(value => Math.max(0, value - 1))}><ChevronLeft size={15}/></button><span>Page {data ? data.number + 1 : 0} of {data?.totalPages ?? 0}</span><button aria-label="Next page" disabled={!data || data.last} onClick={() => setPage(value => value + 1)}><ChevronRight size={15}/></button></div></div>
    </section><div className="table-footnote"><Shield size={15}/>Each price version and administrator action is recorded in <a href="/admin/audit">Audit history <ArrowRight size={13}/></a></div>
    {editor && <PricingEditor service={editor} locations={locations} onClose={() => setEditor(null)} onSave={save}/>}
    {historyService && <HistoryDialog service={historyService} versions={versions} loading={historyLoading} onClose={() => setHistoryService(null)}/>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </main>
}

function Summary({ label, value, note, tone }: { label: string; value: number | string; note: string; tone: string }) { return <article className={`pricing-summary pricing-${tone}`}><span className="pricing-summary-mark"><CalendarClock size={16}/></span><div><span>{label}</span><b>{typeof value === 'number' ? value.toLocaleString() : value}</b><small>{note}</small></div></article> }

function PricingEditor({ service, locations, onClose, onSave }: { service: PricingServiceSummary; locations: LocationRecord[]; onClose: () => void; onSave: (event: FormEvent<HTMLFormElement>) => void }) {
  const tomorrow = new Date(); if (service.currentVersion || service.nextVersion) tomorrow.setDate(tomorrow.getDate() + 1)
  const [regions, setRegions] = useState<RegionalDraft[]>(service.nextVersion?.regionalAdjustments.map(item => ({ locationId: item.locationId, mode: item.mode, value: String(item.value), note: item.note ?? '' })) ?? [])
  const current = service.currentVersion
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="status-dialog pricing-editor-dialog" role="dialog" aria-modal="true" aria-labelledby="pricing-editor-title"><div className="dialog-top"><span className="dialog-icon"><CalendarClock size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div><h2 id="pricing-editor-title">Set service pricing</h2><p>{service.name}. This creates a dated pricing version and preserves earlier prices.</p><form className="pricing-editor-form" onSubmit={onSave}>
    <label className="dialog-label">Effective date<input type="date" name="effectiveFrom" min={dateOnly(new Date())} defaultValue={dateOnly(tomorrow)} required/><small>Existing versions cannot share the same effective date.</small></label>
    <div className="pricing-fields-grid"><label className="dialog-label">Default price (BDT)<input type="number" name="defaultPrice" min="0.01" step="0.01" defaultValue={current?.defaultPrice ?? ''} required/></label><label className="dialog-label">Minimum price (BDT)<input type="number" name="minimumPrice" min="0" step="0.01" defaultValue={current?.minimumPrice ?? '0.00'} required/></label><label className="dialog-label">Starting price (BDT)<input type="number" name="startingPrice" min="0.01" step="0.01" defaultValue={current?.startingPrice ?? ''} placeholder="Optional"/></label><label className="dialog-label">Inspection fee (BDT)<input type="number" name="inspectionFee" min="0" step="0.01" defaultValue={current?.inspectionFee ?? ''} placeholder="Optional"/></label></div>
    <label className="dialog-label">Additional charges<textarea name="additionalCharges" rows={3} defaultValue={current?.additionalCharges.map(item => `${item.name} | ${item.amount}`).join('\n') ?? ''} placeholder={'Replacement part | 450\nEmergency visit | 300'}/><small>One charge per line, formatted as Name | Amount.</small></label>
    <section className="pricing-regions"><div className="pricing-regions-head"><div><b>Regional adjustments</b><small>Optional changes to the default price for a location.</small></div><button type="button" className="pricing-add-region" onClick={() => setRegions(items => [...items, { locationId: '', mode: 'PERCENTAGE', value: '', note: '' }])}><Plus size={14}/> Add location</button></div>{regions.map((region, index) => <div className="pricing-region-row" key={index}><label className="sr-only" htmlFor={`price-location-${index}`}>Location</label><select id={`price-location-${index}`} name="regionLocation" value={region.locationId} onChange={event => setRegions(items => items.map((item, row) => row === index ? { ...item, locationId: event.target.value } : item))}><option value="">Choose location</option>{locations.map(location => <option key={location.id} value={location.id}>{levelName[location.level]} · {location.name}</option>)}</select><label className="sr-only" htmlFor={`price-mode-${index}`}>Adjustment type</label><select id={`price-mode-${index}`} name="regionMode" value={region.mode} onChange={event => setRegions(items => items.map((item, row) => row === index ? { ...item, mode: event.target.value as PricingAdjustmentMode } : item))}><option value="PERCENTAGE">Percent</option><option value="FIXED_AMOUNT">BDT</option></select><label className="pricing-region-value"><span className="sr-only">Adjustment value</span><input name="regionValue" type="number" step="0.01" value={region.value} onChange={event => setRegions(items => items.map((item, row) => row === index ? { ...item, value: event.target.value } : item))} placeholder={region.mode === 'PERCENTAGE' ? '± %' : '± BDT'} required/></label><label className="sr-only" htmlFor={`price-note-${index}`}>Adjustment note</label><input id={`price-note-${index}`} name="regionNote" value={region.note} onChange={event => setRegions(items => items.map((item, row) => row === index ? { ...item, note: event.target.value } : item))} placeholder="Optional note"/><button type="button" className="pricing-remove-region" aria-label="Remove regional adjustment" onClick={() => setRegions(items => items.filter((_, row) => row !== index))}><Trash2 size={14}/></button></div>)}{regions.length === 0 && <div className="pricing-no-regions">No regional adjustments. Service pricing will use the default price across locations.</div>}</section>
    <label className="dialog-label">Reason for change<textarea name="reason" rows={2} maxLength={500} minLength={3} required placeholder="For example: supplier cost update or seasonal price review"/></label>
    <div className="pricing-audit-note"><Shield size={14}/>The effective date, price details, reason and administrator are saved to the audit history.</div><div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary">Save price version</button></div>
  </form></section></div>
}

function HistoryDialog({ service, versions, loading, onClose }: { service: PricingServiceSummary; versions: PricingVersion[]; loading: boolean; onClose: () => void }) {
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="status-dialog pricing-history-dialog" role="dialog" aria-modal="true" aria-labelledby="pricing-history-title"><div className="dialog-top"><span className="dialog-icon"><History size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div><h2 id="pricing-history-title">Pricing history</h2><p>{service.name} · past and scheduled price versions.</p><div className="pricing-history-list">{loading ? <div className="pricing-history-empty">Loading history…</div> : versions.length ? versions.map(version => <article className="pricing-history-item" key={version.id}><div className="pricing-history-top"><span className={`pricing-version-state state-${version.lifecycle.toLowerCase()}`}>{version.lifecycle.toLowerCase()}</span><span>{localDate(version.effectiveFrom)}</span></div><div className="pricing-history-prices"><div><small>Default</small><b>{money(version.defaultPrice)}</b></div><div><small>Minimum</small><b>{money(version.minimumPrice)}</b></div><div><small>Starting</small><b>{money(version.startingPrice)}</b></div><div><small>Inspection</small><b>{money(version.inspectionFee)}</b></div></div><p>{version.reason}</p><small className="pricing-history-meta"><Clock3 size={12}/>Recorded {new Date(version.createdAt).toLocaleString('en-BD')}</small>{version.additionalCharges.length > 0 && <div className="pricing-history-detail">Additional: {version.additionalCharges.map(charge => `${charge.name} ${money(charge.amount)}`).join(' · ')}</div>}{version.regionalAdjustments.length > 0 && <div className="pricing-history-detail">Regions: {version.regionalAdjustments.map(region => `${region.locationName ?? 'Location'} ${region.mode === 'PERCENTAGE' ? `${region.value}%` : money(region.value)}`).join(' · ')}</div>}</article>) : <div className="pricing-history-empty">No pricing changes have been recorded for this service.</div>}</div><div className="dialog-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div></section></div>
}
