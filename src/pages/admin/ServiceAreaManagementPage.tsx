import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Activity, ArrowRight, Check, ChevronDown, CircleHelp, MapPin, Search, Shield, Users, X } from 'lucide-react'
import { api, messageForError, type ProviderAreaAvailability, type ServiceAreaDashboard, type ServiceAreaOptions, type ServiceAreaRecord, type ServiceCoverageStatus } from '../../api'

const levelLabel: Record<ServiceAreaRecord['level'], string> = {
  COUNTRY: 'Country', DIVISION: 'Division', DISTRICT: 'District', UPAZILA_THANA: 'Upazila / Thana', UNION_WARD: 'Union / Ward', AREA_LOCALITY: 'Area / Locality',
}

export default function ServiceAreaManagementPage() {
  const [dashboard, setDashboard] = useState<ServiceAreaDashboard | null>(null)
  const [options, setOptions] = useState<ServiceAreaOptions>({ managers: [], regionalOperators: [] })
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [coverageFilter, setCoverageFilter] = useState('ALL')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(50)
  const [selected, setSelected] = useState<ServiceAreaRecord | null>(null)
  const [providersArea, setProvidersArea] = useState<ServiceAreaRecord | null>(null)
  const [providers, setProviders] = useState<ProviderAreaAvailability[]>([])
  const [providerQuery, setProviderQuery] = useState('')
  const [providerBusy, setProviderBusy] = useState(false)
  const [savingProvider, setSavingProvider] = useState('')
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    setBusy(true); setError('')
    try {
      const { data } = await api.get<ServiceAreaDashboard>('/admin/service-areas', { params: { page, size: pageSize, q: debouncedQuery || undefined, coverage: coverageFilter } })
      setDashboard(data)
      setPage(data.page)
    } catch (failure) { setError(messageForError(failure)) }
    finally { setBusy(false) }
  }, [page, pageSize, debouncedQuery, coverageFilter])
  useEffect(() => { void load() }, [load])
  useEffect(() => {
    const timer = window.setTimeout(() => { setPage(0); setDebouncedQuery(query.trim()) }, 300)
    return () => window.clearTimeout(timer)
  }, [query])
  useEffect(() => { api.get<ServiceAreaOptions>('/admin/service-areas/options').then(({ data }) => setOptions(data)).catch(failure => setError(messageForError(failure))) }, [])

  const byId = useMemo(() => new Map((dashboard?.locations ?? []).map(area => [area.locationId, area])), [dashboard])
  const rows = dashboard?.locations ?? []
  const totalRows = dashboard?.totalLocations ?? 0
  const pageCount = dashboard?.totalPages ?? 0
  const currentPage = dashboard?.page ?? 0
  const pageRows = rows
  const rangeStart = totalRows ? currentPage * pageSize + 1 : 0
  const rangeEnd = totalRows ? Math.min((currentPage + 1) * pageSize, totalRows) : 0

  function notify(message: string) { setToast(message); window.setTimeout(() => setToast(''), 3200) }
  async function saveCoverage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return
    const form = new FormData(event.currentTarget)
    const reason = String(form.get('reason') || '').trim()
    try {
      const status = String(form.get('status')) as ServiceCoverageStatus
      await api.put(`/admin/service-areas/${selected.locationId}`, {
        status,
        active: status === 'ACTIVE',
        managerId: String(form.get('managerId') || '') || null,
        regionalOperatorId: String(form.get('regionalOperatorId') || '') || null,
        reason,
      })
      setSelected(null); notify('Service coverage updated.'); await load()
    } catch (failure) { setError(messageForError(failure)) }
  }

  async function openProviders(area: ServiceAreaRecord) {
    setProvidersArea(area); setProviderQuery(''); setProviderBusy(true)
    try {
      const { data } = await api.get<{ content: ProviderAreaAvailability[] }>(`/admin/service-areas/${area.locationId}/providers`, { params: { size: 100 } })
      setProviders(data.content)
    } catch (failure) { setError(messageForError(failure)); setProviders([]) }
    finally { setProviderBusy(false) }
  }

  async function toggleProvider(provider: ProviderAreaAvailability) {
    if (!providersArea) return
    const available = !provider.available
    const reason = window.prompt(`Reason for marking ${provider.fullName} ${available ? 'available' : 'unavailable'} in ${providersArea.name}:`)
    if (!reason?.trim()) return
    setSavingProvider(provider.providerId)
    try {
      const { data } = await api.patch<ProviderAreaAvailability>(`/admin/service-areas/${providersArea.locationId}/providers/${provider.providerId}`, { available, reason: reason.trim() })
      setProviders(current => current.map(item => item.providerId === data.providerId ? data : item))
      notify(`Provider marked ${available ? 'available' : 'unavailable'} in this area.`); await load()
    } catch (failure) { setError(messageForError(failure)) }
    finally { setSavingProvider('') }
  }

  const visibleProviders = providers.filter(provider => !providerQuery || `${provider.fullName} ${provider.email}`.toLowerCase().includes(providerQuery.toLowerCase()))

  return <main className="page-content service-area-page">
    <div className="page-heading service-area-heading"><div><span className="eyebrow">MARKETPLACE OPERATIONS</span><h1>Service area management</h1><p>Choose where customers can book and review provider readiness by location.</p></div><span className="total-chip"><MapPin size={15}/>{dashboard?.activeLocations ?? 0} active locations</span></div>
    <section className="service-area-rule"><span><CircleHelp size={18}/></span><div><b>Location records do not activate service.</b><p>Coverage must be enabled here. A rule applies to its location and descendants; a nearer rule can override it.</p></div></section>

    <section className="service-area-metrics" aria-label="Coverage summary">
      <Metric label="Covered locations" value={dashboard?.coveredLocations ?? 0} detail="Includes inherited coverage" tone="teal"/>
      <Metric label="Unserved areas" value={dashboard?.unservedLeafLocations ?? 0} detail="Uncovered leaf locations" tone="amber"/>
      <Metric label="Available providers" value={dashboard?.availableProviders ?? 0} detail="Active provider assignments" tone="blue"/>
    </section>

    <section className="users-panel service-area-panel">
      <div className="users-toolbar service-area-toolbar"><label className="search-form"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search location or parent" aria-label="Search service areas"/></label><label className="service-area-filter"><span className="sr-only">Filter coverage</span><select value={coverageFilter} onChange={event => { setCoverageFilter(event.target.value); setPage(0) }}><option value="ALL">All coverage</option><option value="ACTIVE">Active</option><option value="COMING_SOON">Coming soon</option><option value="NOT_AVAILABLE">Not available</option></select><ChevronDown size={14}/></label><div className="service-area-result-count">{totalRows.toLocaleString()} matching locations</div></div>
      {error && <div className="location-error" role="alert">{error}<button className="button button-quiet" onClick={() => void load()}>Retry</button></div>}
      <div className="table-wrap"><table className="users-table service-area-table"><thead><tr><th>LOCATION</th><th>COVERAGE</th><th>PROVIDER AVAILABILITY</th><th>SERVICE MANAGER</th><th>REGIONAL OPERATOR</th><th>ACTIONS</th></tr></thead><tbody>
        {busy ? <tr className="loading-row"><td colSpan={6}><span/><span/><span/><span/></td></tr> : pageRows.length ? pageRows.map(area => <tr className="user-row" key={area.locationId}>
          <td><div className="service-area-location"><span className="service-area-pin"><MapPin size={15}/></span><span><b>{area.name}</b><small>{levelLabel[area.level]} · {area.code}{area.coverageSourceName && area.coverageSourceName !== area.name ? ` · via ${area.coverageSourceName}` : ''}</small></span></div></td>
          <td><span className={`service-area-state ${area.coverageStatus === 'ACTIVE' ? 'is-covered' : 'is-unserved'}`}><i/>{area.coverageStatus === 'ACTIVE' ? (area.explicitlyConfigured ? 'Active · explicit' : 'Active · inherited') : area.coverageStatus === 'COMING_SOON' ? 'Coming soon' : 'Not available'}</span></td>
          <td><button className="service-provider-count" onClick={() => void openProviders(area)}><Users size={15}/><b>{area.availableProviders}</b><span>of {area.assignedProviders} assigned</span><ArrowRight size={14}/></button></td>
          <td>{area.serviceManagerName || <span className="muted-value">Unassigned</span>}</td><td>{area.regionalOperatorName || <span className="muted-value">Unassigned</span>}</td>
          <td><div className="service-area-actions"><button className="button button-quiet" onClick={() => setSelected(area)}>{area.explicitlyConfigured ? 'Edit coverage' : 'Configure'}</button><button className="manager-icon-action" title="Review provider availability" aria-label={`Review providers in ${area.name}`} onClick={() => void openProviders(area)}><Users size={15}/></button></div></td>
        </tr>) : <tr className="empty-row"><td colSpan={6}><div className="empty-state"><span className="empty-icon"><MapPin size={18}/></span><b>{dashboard?.activeLocations ? 'No matching areas' : 'No active locations yet'}</b><p>{dashboard?.activeLocations ? 'Adjust the search or coverage filter.' : 'Add the location hierarchy first, then activate coverage where service is ready.'}</p>{dashboard?.activeLocations ? <button className="button button-quiet" onClick={() => { setQuery(''); setCoverageFilter('ALL') }}>Clear filters</button> : <a className="button button-quiet" href="/admin/locations">Open locations <ArrowRight size={14}/></a>}</div></td></tr>}
      </tbody></table></div>
      <div className="location-table-footer service-area-footer"><span className="service-area-range">Showing <b>{rangeStart.toLocaleString()}–{rangeEnd.toLocaleString()}</b> of <b>{totalRows.toLocaleString()}</b> locations</span><div className="service-area-pagination"><label>Rows per page<select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(0) }}><option value={50}>50</option><option value={25}>25</option><option value={100}>100</option></select></label><button className="button button-quiet" disabled={currentPage === 0 || busy} onClick={() => setPage(value => Math.max(0, value - 1))}>Previous</button><span>Page {totalRows ? currentPage + 1 : 0} of {pageCount}</span><button className="button button-quiet" disabled={currentPage + 1 >= pageCount || busy} onClick={() => setPage(value => Math.min(pageCount - 1, value + 1))}>Next</button></div><span className="service-area-audit"><Shield size={14}/> Changes are recorded in <a href="/admin/audit">Audit history <ArrowRight size={12}/></a></span></div>
    </section>

    {selected && <CoverageDialog area={selected} options={options} onClose={() => setSelected(null)} onSave={saveCoverage}/>}
    {providersArea && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setProvidersArea(null) }}><section className="status-dialog service-provider-dialog" role="dialog" aria-modal="true" aria-labelledby="service-provider-title"><div className="dialog-top"><span className="dialog-icon"><Users size={17}/></span><button className="icon-button" aria-label="Close" onClick={() => setProvidersArea(null)}><X size={17}/></button></div><h2 id="service-provider-title">Provider availability</h2><p>{lineage(providersArea, byId)} · availability is specific to this location.</p><label className="search-form service-provider-search"><Search size={15}/><input value={providerQuery} onChange={event => setProviderQuery(event.target.value)} placeholder="Search providers" aria-label="Search providers"/></label><div className="service-provider-list">{providerBusy ? <div className="service-provider-empty">Loading providers…</div> : visibleProviders.length ? visibleProviders.map(provider => <div className="service-provider-row" key={provider.providerId}><span className="service-provider-avatar">{provider.fullName.split(' ').map(word => word[0]).slice(0, 2).join('').toUpperCase()}</span><span className="service-provider-identity"><b>{provider.fullName}</b><small>{provider.email} · {provider.accountStatus.replaceAll('_', ' ').toLowerCase()}</small></span><button className={`service-provider-toggle ${provider.available ? 'enabled' : ''}`} disabled={savingProvider === provider.providerId || provider.accountStatus !== 'ACTIVE' || (!providersArea.covered && !provider.available)} onClick={() => void toggleProvider(provider)}>{provider.available ? <><Check size={14}/> Available</> : 'Mark available'}</button></div>) : <div className="service-provider-empty">No providers match this area or search.</div>}</div><div className="service-provider-note"><Activity size={14}/> An active provider and active service coverage are required before availability can be enabled.</div></section></div>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </main>
}

function Metric({ label, value, detail, tone }: { label: string; value: number; detail: string; tone: string }) {
  return <article className={`service-area-metric metric-${tone}`}><span className="service-area-metric-icon"><MapPin size={17}/></span><div><span>{label}</span><b>{value.toLocaleString()}</b><small>{detail}</small></div></article>
}

function CoverageDialog({ area, options, onClose, onSave }: { area: ServiceAreaRecord; options: ServiceAreaOptions; onClose: () => void; onSave: (event: FormEvent<HTMLFormElement>) => void }) {
  const current = area.explicitCoverageStatus ?? area.coverageStatus ?? (area.covered ? 'ACTIVE' : 'NOT_AVAILABLE')
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="status-dialog service-coverage-dialog" role="dialog" aria-modal="true" aria-labelledby="service-coverage-title"><div className="dialog-top"><span className="dialog-icon"><MapPin size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div><h2 id="service-coverage-title">Configure service coverage</h2><p>{area.name} · this rule applies here and below, until a closer rule overrides it.</p><form className="location-editor-form" onSubmit={onSave}><label className="dialog-label">Service availability<select name="status" defaultValue={current}><option value="ACTIVE">Active · customers can book</option><option value="COMING_SOON">Coming soon · not bookable</option><option value="NOT_AVAILABLE">Not available · not bookable</option></select></label><label className="dialog-label">Service manager<select name="managerId" defaultValue={area.serviceManagerId ?? ''}><option value="">No manager assigned</option>{options.managers.map(person => <option key={person.id} value={person.id}>{person.name} · {person.email}</option>)}</select></label><label className="dialog-label">Regional operator<select name="regionalOperatorId" defaultValue={area.regionalOperatorId ?? ''}><option value="">No operator assigned</option>{options.regionalOperators.map(person => <option key={person.id} value={person.id}>{person.name} · {person.email}</option>)}</select></label><label className="dialog-label">Reason for change<textarea name="reason" maxLength={500} minLength={3} required placeholder="Describe the coverage decision"/></label><div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary">Save coverage</button></div></form></section></div>
}

function lineage(area: ServiceAreaRecord, byId: Map<string, ServiceAreaRecord>) { const names = [area.name]; let parent = area.parentId ? byId.get(area.parentId) : undefined; while (parent) { names.unshift(parent.name); parent = parent.parentId ? byId.get(parent.parentId) : undefined } return names.join(' / ') }
