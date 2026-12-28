import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, BriefcaseBusiness, ChevronLeft, ChevronRight, CirclePlus, ClipboardList, Clock3, Pencil, Search, Shield, ToggleLeft, ToggleRight, X } from 'lucide-react'
import { api, messageForError, type ManagedService, type Page, type PricingMethod, type ServiceCategory } from '../../api'
import './loading-states.css'

const pricingNames: Record<PricingMethod, string> = {
  FIXED_PRICE: 'Fixed price',
  STARTING_FROM: 'Starting from',
  QUOTATION_REQUIRED: 'Quotation required',
  INSPECTION_REQUIRED: 'Inspection required',
}
type Draft = ManagedService | null
const lines = (value: FormDataEntryValue | null) => String(value ?? '').split('\n').map(item => item.trim()).filter(Boolean)
const readable = (slug: string) => slug.split('-').map(part => part ? part[0].toUpperCase() + part.slice(1) : '').join(' ')

export default function ServiceManagementPage() {
  const [pageData, setPageData] = useState<Page<ManagedService> | null>(null)
  const [categories, setCategories] = useState<ServiceCategory[]>([])
  const [queryInput, setQueryInput] = useState('')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState('')
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<Draft | undefined>(undefined)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { q: query || undefined, active: active === '' ? undefined : active === 'true', page, size: 10 }
      const { data } = await api.get<Page<ManagedService>>('/admin/services', { params })
      setPageData(data)
    } catch (failure) {
      setError(messageForError(failure))
    } finally {
      setLoading(false)
    }
  }, [query, active, page])

  useEffect(() => { void load() }, [load])
  useEffect(() => {
    api.get<ServiceCategory[]>('/admin/service-categories', { params: { activeOnly: true } })
      .then(({ data }) => setCategories(data))
      .catch(() => setCategories([]))
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const method = draft?.pricingMethod ?? String(form.get('pricingMethod')) as PricingMethod
    const body = {
      categorySlug: String(form.get('categorySlug') || '').trim().toLowerCase(),
      name: String(form.get('name') || '').trim(),
      slug: String(form.get('slug') || '').trim().toLowerCase(),
      description: String(form.get('description') || '').trim(),
      pricingMethod: method,
      startingPrice: draft ? draft.startingPrice : null,
      estimatedMinutes: form.get('estimatedMinutes') ? Number(form.get('estimatedMinutes')) : null,
      includedTasks: lines(form.get('includedTasks')),
      excludedTasks: lines(form.get('excludedTasks')),
      requirements: lines(form.get('requirements')),
    }
    try {
      if (draft) await api.put(`/admin/services/${draft.id}`, body)
      else await api.post('/admin/services', body)
      setDraft(undefined)
      notify(draft ? 'Service updated.' : 'Service created inactive.')
      await load()
    } catch (failure) {
      setError(messageForError(failure))
    }
  }

  async function changeStatus(service: ManagedService) {
    const next = !service.active
    const reason = window.prompt(`Reason for ${next ? 'activating' : 'deactivating'} ${service.name}:`)
    if (!reason?.trim()) return
    try {
      await api.patch(`/admin/services/${service.id}/status`, { active: next, reason: reason.trim() })
      notify(`Service ${next ? 'activated' : 'deactivated'}.`)
      await load()
    } catch (failure) {
      setError(messageForError(failure))
    }
  }

  function notify(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(''), 3200)
  }

  return <main className="page-content service-admin-page">
    <div className="page-heading service-admin-heading">
      <div><span className="eyebrow">MARKETPLACE</span><h1>Service management</h1><p>Maintain service details, customer expectations, pricing and availability.</p></div>
      <div className="service-admin-actions"><span className="total-chip"><BriefcaseBusiness size={15}/>{pageData?.totalElements ?? 0} services</span><button className="button button-primary" onClick={() => setDraft(null)}><CirclePlus size={15}/> Add service</button></div>
    </div>
    <section className="users-panel service-admin-panel">
      <div className="users-toolbar service-admin-toolbar">
        <form className="search-form" onSubmit={event => { event.preventDefault(); setPage(0); setQuery(queryInput.trim()) }}><Search size={16}/><input aria-label="Search services" value={queryInput} onChange={event => setQueryInput(event.target.value)} placeholder="Search service, slug or category"/><button>Search</button></form>
        <div className="filters"><label className="sr-only" htmlFor="service-status">Filter status</label><select id="service-status" value={active} onChange={event => { setActive(event.target.value); setPage(0) }}><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select></div>
      </div>
      {error && <div className="service-admin-error" role="alert">{error}<button className="button button-quiet" onClick={() => void load()}>Retry</button></div>}
      <div className="table-wrap"><table className="users-table service-admin-table">
        <thead><tr><th>SERVICE</th><th>CATEGORY</th><th>PRICING</th><th>DURATION</th><th>SERVICE DETAILS</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
        <tbody>{loading ? Array.from({ length: 7 }, (_, row) => <tr className="service-skeleton-row" key={row} aria-hidden="true">
          <td><i/><span/></td><td><span/></td><td><span/><small/></td><td><span/></td><td><span/><small/></td><td><span/></td><td><i/><i/></td>
        </tr>) : pageData?.content.length ? pageData.content.map(service => <tr className="user-row" key={service.id}>
          <td className="user-main-cell"><div className="account-cell"><div className="table-avatar avatar-provider"><BriefcaseBusiness size={15}/></div><div><b>{service.name}</b><small>/{service.slug}</small></div></div></td>
          <td><span className="service-category-pill">{readable(service.categorySlug)}</span></td>
          <td><span className="service-price-cell">{service.startingPrice == null ? 'Price on request' : `৳${Number(service.startingPrice).toLocaleString('en-BD')}`}</span><small className="service-pricing-method">{pricingNames[service.pricingMethod]}</small></td>
          <td><span className="service-duration-cell">{service.estimatedMinutes ? <><Clock3 size={13}/>{service.estimatedMinutes} min</> : 'Not set'}</span></td>
          <td><span className="service-content-cell"><ClipboardList size={13}/>{service.includedTasks.length} included · {service.excludedTasks.length} excluded · {service.requirements.length} requirements</span><span className={`service-warranty-pill ${service.warrantyEligible ? 'eligible' : ''}`}>{service.warrantyEligible ? <><BadgeCheck size={12}/>{service.warrantyDurationDays} day warranty</> : 'No warranty policy'}</span></td>
          <td><span className={`status-pill ${service.active ? 'active' : 'inactive'}`}><i/>{service.active ? 'Active' : 'Inactive'}</span></td>
          <td className="service-row-actions"><button className="manager-icon-action" title="Edit service" aria-label={`Edit ${service.name}`} onClick={() => setDraft(service)}><Pencil size={14}/></button><button className="manager-icon-action" title={service.active ? 'Deactivate' : 'Activate'} aria-label={`${service.active ? 'Deactivate' : 'Activate'} ${service.name}`} onClick={() => void changeStatus(service)}>{service.active ? <ToggleRight size={16}/> : <ToggleLeft size={16}/>}</button></td>
        </tr>) : <tr className="empty-row"><td colSpan={7}><div className="empty-state"><span className="empty-icon"><BriefcaseBusiness size={18}/></span><b>No services found</b><p>Add a service or adjust the current filters.</p><button className="button button-quiet" onClick={() => { setQuery(''); setQueryInput(''); setActive('') }}>Clear filters</button></div></td></tr>}</tbody>
      </table></div>
      <div className="table-footer"><span>{pageData?.totalElements ?? 0} service records</span><div className="pagination"><button aria-label="Previous page" disabled={!pageData || pageData.first} onClick={() => setPage(value => Math.max(0, value - 1))}><ChevronLeft size={15}/></button><span>Page {pageData ? pageData.number + 1 : 0} of {pageData?.totalPages ?? 0}</span><button aria-label="Next page" disabled={!pageData || pageData.last} onClick={() => setPage(value => value + 1)}><ChevronRight size={15}/></button></div></div>
    </section>
    <div className="table-footnote"><Shield size={15}/>Service changes and status decisions are recorded in <a href="/admin/audit">Audit history <ArrowRight size={13}/></a></div>
    {draft !== undefined && <ServiceEditor service={draft} categories={categories} onClose={() => setDraft(undefined)} onSave={save}/>} {toast && <div className="toast" role="status">{toast}</div>}
  </main>
}

function ServiceEditor({ service, categories, onClose, onSave }: { service: ManagedService | null; categories: ServiceCategory[]; onClose: () => void; onSave: (event: FormEvent<HTMLFormElement>) => void }) {
  const [pricing, setPricing] = useState<PricingMethod>(service?.pricingMethod ?? 'FIXED_PRICE')
  const roots = categories.filter(category => category.parentId === null).sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name))
  const children = categories.filter(category => category.parentId !== null)
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section className="status-dialog service-editor" role="dialog" aria-modal="true" aria-labelledby="service-editor-title">
    <div className="dialog-top"><span className="dialog-icon"><BriefcaseBusiness size={17}/></span><button className="icon-button" aria-label="Close" onClick={onClose}><X size={17}/></button></div>
    <h2 id="service-editor-title">{service ? 'Edit service' : 'Add service'}</h2><p>Define the work, customer requirements and catalogue details for this service.</p>
    <form className="service-editor-form" onSubmit={onSave}>
      <label className="dialog-label">Service category<select name="categorySlug" defaultValue={service?.categorySlug ?? ''} required><option value="" disabled>Select an active category</option>{roots.map(root => <optgroup key={root.id} label={root.name}><option value={root.slug}>{root.name}</option>{children.filter(child => child.parentId === root.id).map(child => <option key={child.id} value={child.slug}>↳ {child.name}</option>)}</optgroup>)}</select>{!categories.length && <small>Create and activate a category before adding a service. <Link to="/admin/categories">Manage categories</Link></small>}</label>
      <label className="dialog-label">Service name<input name="name" defaultValue={service?.name} maxLength={120} required/></label>
      <label className="dialog-label">URL slug<input name="slug" defaultValue={service?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={140} required/></label>
      <label className="dialog-label">Description<textarea name="description" defaultValue={service?.description} maxLength={2000} rows={3} required/></label>
      {service ? <div className="service-editor-info"><BadgeCheck size={14}/>Pricing method: {pricingNames[service.pricingMethod]}. Price amounts and effective dates are managed in <Link to="/admin/pricing" onClick={onClose}>Pricing management</Link>.</div> : <><label className="dialog-label">Pricing method<select name="pricingMethod" value={pricing} onChange={event => setPricing(event.target.value as PricingMethod)}>{Object.entries(pricingNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><div className="service-editor-info"><BadgeCheck size={14}/>Set the service amount and effective date after creating it in <Link to="/admin/pricing">Pricing management</Link>.</div></>}
      <label className="dialog-label">Estimated duration (minutes)<input name="estimatedMinutes" type="number" min="1" max="1440" defaultValue={service?.estimatedMinutes ?? ''} placeholder="Optional"/></label>
      <div className="service-content-fields"><label className="dialog-label">Included tasks<textarea name="includedTasks" defaultValue={service?.includedTasks.join('\n') ?? ''} maxLength={5000} rows={4} placeholder={'Example:\nClean appliance exterior\nTest operation'}/><small>One task per line, up to 25 tasks. Tell customers exactly what the service covers.</small></label>
      <label className="dialog-label">Excluded tasks<textarea name="excludedTasks" defaultValue={service?.excludedTasks.join('\n') ?? ''} maxLength={5000} rows={4} placeholder={'Example:\nReplacement parts\nWall repair'}/><small>One exclusion per line, up to 25 items.</small></label>
      <label className="dialog-label">Customer requirements<textarea name="requirements" defaultValue={service?.requirements.join('\n') ?? ''} maxLength={5000} rows={3} placeholder={'Example:\nProvide safe access to the work area\nKeep pets away during service'}/><small>One requirement per line, up to 25 items.</small></label></div>
      <div className="service-editor-info"><BadgeCheck size={14}/>{service?.warrantyEligible?`${service.warrantyDurationDays} day warranty policy is active.`:'No warranty promise is published for this service.'} <Link to="/admin/warranty">Manage warranty policies</Link></div>
      <div className="service-editor-info"><Shield size={14}/>New services start inactive. Activating availability is a separate, audited action.</div>
      <div className="dialog-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={!categories.length}>{service ? 'Save changes' : 'Create service'}</button></div>
    </form>
  </section></div>
}
