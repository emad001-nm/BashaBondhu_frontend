import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Activity, ArrowRight, BadgeCheck, BriefcaseBusiness, ChevronLeft, ChevronRight, Clock3, Edit3, LockKeyhole, Plus, Search, Shield, UserPlus, Users, X } from 'lucide-react'
import { api, messageForError, type AccountStatus, type AuditRecord, type ManagerAccount, type ManagerOptions, type ManagerPermission, type ManagerRegion, type Page } from '../../api'

const statusOptions: AccountStatus[] = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'PENDING_VERIFICATION']
const permissionLabels: Record<ManagerPermission, string> = {
  BOOKINGS_VIEW: 'View assigned bookings', BOOKINGS_MANAGE: 'Add booking management notes', BOOKING_ESCALATE: 'Escalate operational issues',
  QUOTATIONS_REVIEW: 'Review quotations', QUOTATIONS_MONITOR: 'Monitor assigned quotations', QUOTATION_ESCALATE: 'Escalate suspicious quotations',
  CUSTOMERS_VIEW: 'View customer records', CUSTOMER_ABUSE_ESCALATE: 'Escalate suspected account abuse',
  PROVIDERS_VIEW: 'View provider records', PROVIDER_REVIEW_RECOMMEND: 'Recommend provider verification review',
  PROVIDER_MISCONDUCT_ESCALATE: 'Escalate provider conduct concerns', SERVICES_VIEW: 'View assigned categories and services',
  SERVICE_SUGGEST: 'Suggest a service', SERVICE_DESCRIPTION_UPDATE: 'Update service descriptions',
  SERVICE_ACTIVATION_REQUEST: 'Request service activation', PRICING_VIEW: 'View assigned pricing and history',
  PRICING_SUGGEST: 'Suggest regional pricing', PRICING_ADJUST: 'Apply authorized regional pricing',
  SERVICE_AREAS_VIEW: 'View assigned service coverage', SERVICE_AREA_EXPANSION_RECOMMEND: 'Recommend service area expansion',
  SCHEDULE_VIEW: 'View provider schedules', MISSED_APPOINTMENT_ESCALATE: 'Escalate repeated missed appointments',
  COMPLAINTS_MANAGE: 'Manage complaints', COMPLAINTS_VIEW: 'View scoped complaints', COMPLAINTS_ASSIGN: 'Assign complaints to support', COMPLAINTS_NOTE: 'Add internal complaint notes', COMPLAINTS_ESCALATE: 'Escalate complaints',
  REFUNDS_VIEW: 'View scoped refund requests', REFUNDS_RECOMMEND: 'Recommend refund decisions', REFUNDS_ESCALATE: 'Escalate refunds to finance',
  PROVIDER_PERFORMANCE_VIEW: 'View provider performance', REVENUE_REPORT_VIEW: 'View scoped revenue reports', PROMOTIONS_VIEW: 'View eligible promotions', PROMOTION_REQUEST: 'Request local promotions', REPORTS_VIEW: 'View reports',
}
const readable = (value: string) => value.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase())

type Assignment = Pick<ManagerAccount, 'categorySlugs' | 'regions' | 'permissions'>

export default function ManagerManagementPage() {
  const [data, setData] = useState<Page<ManagerAccount> | null>(null)
  const [options, setOptions] = useState<ManagerOptions | null>(null)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<ManagerAccount | 'create' | null>(null)
  const [activityManager, setActivityManager] = useState<ManagerAccount | null>(null)
  const [toast, setToast] = useState('')

  const load = useCallback(async (targetPage = page) => {
    setLoading(true); setError('')
    try {
      const params = new URLSearchParams({ page: String(targetPage), size: '20' })
      if (search) params.set('q', search)
      if (status) params.set('status', status)
      const [list, choice] = await Promise.all([
        api.get<Page<ManagerAccount>>(`/admin/managers?${params}`),
        options ? Promise.resolve(null) : api.get<ManagerOptions>('/admin/managers/options'),
      ])
      setData(list.data)
      if (choice) setOptions(choice.data)
    } catch (failure) { setError(messageForError(failure)) }
    finally { setLoading(false) }
  }, [page, search, status, options])

  useEffect(() => { void load(page) }, [load, page])

  async function changeStatus(manager: ManagerAccount) {
    const next: AccountStatus = manager.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    const reason = window.prompt(`Reason for changing ${manager.fullName}'s status to ${readable(next)}:`)
    if (!reason?.trim()) return
    try {
      await api.patch(`/admin/users/${manager.id}/status`, { status: next, reason: reason.trim() })
      setToast(`Manager ${next === 'ACTIVE' ? 'activated' : 'deactivated'}.`)
      window.setTimeout(() => setToast(''), 3200)
      await load(page)
    } catch (failure) { setError(messageForError(failure)) }
  }

  async function saveManager(event: FormEvent<HTMLFormElement>, assignments: Assignment) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const body = {
      fullName: String(form.get('fullName') ?? '').trim(),
      email: String(form.get('email') ?? '').trim(),
      phone: String(form.get('phone') ?? '').trim() || null,
      password: String(form.get('password') ?? ''),
      ...assignments,
    }
    try {
      if (editor === 'create') await api.post('/admin/managers', body)
      else if (editor) await api.put(`/admin/managers/${editor.id}`, assignments)
      setEditor(null); setToast(editor === 'create' ? 'Manager account created and set inactive.' : 'Manager assignments updated.')
      window.setTimeout(() => setToast(''), 3200); await load(0); setPage(0)
    } catch (failure) { setError(messageForError(failure)) }
  }

  const total = data?.totalElements ?? 0
  return <main className="page-content manager-page">
    <div className="page-heading manager-heading"><div><span className="eyebrow">TEAM & ACCESS</span><h1>Manager management</h1><p>Create manager accounts and control their service, region and workspace access.</p></div><div className="manager-heading-actions"><span className="total-chip"><Users size={15}/>{total} managers</span><button className="button button-primary" onClick={() => setEditor('create')}><Plus size={15}/> Add manager</button></div></div>
    <section className="users-panel manager-panel">
      <div className="users-toolbar manager-toolbar"><form className="search-form" onSubmit={event => { event.preventDefault(); setPage(0); setSearch(query.trim()) }}><Search size={16}/><input aria-label="Search managers" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name, email, phone or ID"/><button>Search</button></form><div className="filters"><label className="sr-only" htmlFor="manager-status">Filter manager status</label><select id="manager-status" value={status} onChange={event => { setStatus(event.target.value); setPage(0) }}><option value="">All statuses</option>{statusOptions.map(item => <option key={item} value={item}>{readable(item)}</option>)}</select></div></div>
      {error && <div className="manager-error" role="alert">{error}<button className="button button-quiet" onClick={() => void load(page)}>Try again</button></div>}
      <div className="table-wrap"><table className="users-table manager-table"><thead><tr><th>MANAGER</th><th>STATUS</th><th>SERVICE CATEGORIES</th><th>REGIONS</th><th>PERMISSIONS</th><th>JOINED</th><th>ACTIONS</th></tr></thead><tbody>
        {loading ? <tr className="loading-row"><td colSpan={7}><span/><span/><span/><span/></td></tr> : data?.content.length ? data.content.map(manager => <tr className="user-row" key={manager.id}>
          <td className="user-main-cell"><div className="account-cell"><div className="table-avatar avatar-service_manager">{manager.fullName.split(' ').slice(0, 2).map(part => part[0]).join('').toUpperCase()}</div><div><b>{manager.fullName}</b><small>{manager.email}{manager.phone ? ` · ${manager.phone}` : ''}</small></div></div></td>
          <td className="user-status-cell"><span className={`status-pill ${manager.status.toLowerCase()}`}><i/>{readable(manager.status)}</span></td>
          <td><span className="manager-summary">{manager.categorySlugs.length ? manager.categorySlugs.map(readable).join(', ') : 'No categories'}</span></td>
          <td><span className="manager-summary">{manager.regions.length ? manager.regions.map(region => options?.regions.find(item=>item.code===region)?.name??region).join(', ') : 'No regions'}</span></td>
          <td><span className="manager-count"><LockKeyhole size={13}/>{manager.permissions.length} assigned</span></td>
          <td className="date-cell">{new Date(manager.createdAt).toLocaleDateString()}</td>
          <td className="manager-actions"><button className="manager-icon-action" aria-label={`Edit ${manager.fullName} assignments`} title="Assignments and permissions" onClick={() => setEditor(manager)}><Edit3 size={15}/></button><button className="manager-icon-action" aria-label={`View ${manager.fullName} activity`} title="Activity history" onClick={() => setActivityManager(manager)}><Activity size={15}/></button><button className="manager-status-action" onClick={() => void changeStatus(manager)} disabled={manager.status === 'SUSPENDED' || manager.status === 'PENDING_VERIFICATION'}>{manager.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}</button></td>
        </tr>) : <tr className="empty-row"><td colSpan={7}><div className="empty-state"><span className="empty-icon"><Users size={18}/></span><b>No managers found</b><p>Try another search, or create a manager account.</p><button className="button button-quiet" onClick={() => { setQuery(''); setSearch(''); setStatus('') }}>Clear filters</button></div></td></tr>}
      </tbody></table></div>
      <div className="table-footer"><span>Showing {total ? data!.number * data!.size + 1 : 0}–{data ? Math.min((data.number + 1) * data.size, total) : 0} of {total} managers</span><div className="pagination"><button aria-label="Previous page" disabled={!data || data.first} onClick={() => setPage(value => Math.max(0, value - 1))}><ChevronLeft size={15}/></button><span>Page {data ? data.number + 1 : 0} of {data?.totalPages ?? 0}</span><button aria-label="Next page" disabled={!data || data.last} onClick={() => setPage(value => value + 1)}><ChevronRight size={15}/></button></div></div>
    </section>
    <div className="table-footnote"><Shield size={15}/>Manager account, assignment and status changes are recorded in <a href="/admin/audit">Audit history <ArrowRight size={13}/></a></div>
    {editor && options && <ManagerEditor manager={editor === 'create' ? null : editor} options={options} onClose={() => setEditor(null)} onSave={saveManager}/>}
    {activityManager && <ManagerActivity manager={activityManager} onClose={() => setActivityManager(null)}/>}
    {toast && <div className="toast" role="status">{toast}</div>}
  </main>
}

function ManagerEditor({ manager, options, onClose, onSave }: { manager: ManagerAccount | null; options: ManagerOptions; onClose: () => void; onSave: (event: FormEvent<HTMLFormElement>, assignments: Assignment) => Promise<void> }) {
  const [categories, setCategories] = useState<string[]>(manager?.categorySlugs ?? [])
  const [regions, setRegions] = useState<ManagerRegion[]>(manager?.regions ?? [])
  const [permissions, setPermissions] = useState<ManagerPermission[]>(manager?.permissions ?? [])
  const toggle = <T extends string,>(value: T, values: T[], setter: (values: T[]) => void) => setter(values.includes(value) ? values.filter(item => item !== value) : [...values, value])
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="status-dialog manager-editor" role="dialog" aria-modal="true" aria-labelledby="manager-editor-title"><div className="dialog-top"><span className="dialog-icon"><UserPlus size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div><h2 id="manager-editor-title">{manager ? 'Manager access' : 'Create manager account'}</h2><p>{manager ? 'Assign the service areas and permissions this manager needs.' : 'New manager accounts start inactive. Activate the account after reviewing its assignments.'}</p><form onSubmit={event => void onSave(event, { categorySlugs: categories, regions, permissions })} className="manager-form">
    {!manager && <div className="manager-form-grid"><label className="dialog-label">Full name<input name="fullName" autoComplete="name" required maxLength={160}/></label><label className="dialog-label">Email address<input name="email" type="email" autoComplete="email" required maxLength={254}/></label><label className="dialog-label">Phone number<input name="phone" type="tel" autoComplete="tel" placeholder="Optional"/></label><label className="dialog-label">Initial password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required/><small>Use at least 12 characters. Share it with the manager securely.</small></label></div>}
    <fieldset className="manager-choice-group"><legend><BriefcaseBusiness size={15}/> Service categories</legend>{options.categorySlugs.length ? <div className="manager-checkbox-grid">{options.categorySlugs.map(category => <label key={category}><input type="checkbox" checked={categories.includes(category)} onChange={() => toggle(category, categories, setCategories)}/><span>{readable(category)}</span></label>)}</div> : <p className="manager-inline-note">No active service categories are available yet.</p>}</fieldset>
    <fieldset className="manager-choice-group"><legend><Activity size={15}/> Divisions</legend>{options.regions.length?<div className="manager-checkbox-grid">{options.regions.map(region => <label key={region.code}><input type="checkbox" checked={regions.includes(region.code)} onChange={() => toggle(region.code, regions, setRegions)}/><span>{region.name}</span></label>)}</div>:<p className="manager-inline-note">Add active division locations before assigning a manager region.</p>}</fieldset>
    <fieldset className="manager-choice-group"><legend><LockKeyhole size={15}/> Permissions</legend><div className="manager-permission-list">{options.permissions.map(permission => <label key={permission}><input type="checkbox" checked={permissions.includes(permission)} onChange={() => toggle(permission, permissions, setPermissions)}/><span><b>{permissionLabels[permission]}</b><small>{permission === 'BOOKINGS_MANAGE' ? 'Change booking lifecycle and assignments' : `Allow access to ${permissionLabels[permission].toLowerCase()}`}</small></span></label>)}</div></fieldset>
    <div className="manager-form-note"><Shield size={14}/>Manager access is limited to the selected service categories and regions.</div><div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary">{manager ? 'Save access' : 'Create manager'}</button></div>
  </form></section></div>
}

function ManagerActivity({ manager, onClose }: { manager: ManagerAccount; onClose: () => void }) {
  const [history, setHistory] = useState<AuditRecord[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => { api.get<Page<AuditRecord>>(`/admin/users/${manager.id}/history?size=50`).then(({ data }) => setHistory(data.content)).catch(failure => setError(messageForError(failure))).finally(() => setLoading(false)) }, [manager.id])
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="status-dialog manager-activity" role="dialog" aria-modal="true" aria-labelledby="manager-activity-title"><div className="dialog-top"><span className="dialog-icon"><Clock3 size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div><h2 id="manager-activity-title">Activity history</h2><p>Administrator changes recorded for <b>{manager.fullName}</b>.</p>{loading ? <div className="manager-activity-empty">Loading activity…</div> : error ? <div className="manager-activity-empty">{error}</div> : history.length ? <div className="manager-activity-list">{history.map(record => <article key={record.id}><span className="manager-activity-icon"><BadgeCheck size={14}/></span><div><b>{readable(record.actionType)}</b><p>{record.previousValue ? `${record.previousValue} → ` : ''}{record.newValue ?? 'Account activity recorded'}</p><time>{new Date(record.occurredAt).toLocaleString()}</time></div></article>)}</div> : <div className="manager-activity-empty"><Activity size={18}/><b>No account changes recorded</b><span>Manager activity will appear here when access or status changes.</span></div>}<div className="dialog-actions"><button className="button button-quiet" onClick={onClose}>Close</button></div></section></div>
}
