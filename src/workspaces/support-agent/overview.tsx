import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, ArrowRight, CheckCircle2, Clock3, Headphones, ListChecks, MessageSquareText, RefreshCw, Timer, TrendingUp, UserRoundCheck } from 'lucide-react'
import { api, cachedGet, messageForError, readCachedSync } from '../../api'
import './overview.css'

type SupportOverview = {
  openTickets: number
  assignedTickets: number
  inProgressTickets: number
  resolvedTickets: number
  highPriorityTickets: number
  averageResponseMinutes: number | null
  averageResolutionMinutes: number | null
}

type Props = { user: { fullName: string }; onNavigate: (key: string) => void }

function duration(minutes: number | null) {
  if (minutes == null) return '—'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60
  return remaining ? `${hours}h ${remaining}m` : `${hours}h`
}

export default function SupportAgentOverview({ user, onNavigate }: Props) {
  const [data, setData] = useState<SupportOverview | null>(() => readCachedSync<SupportOverview>('/support-agent/overview'))
  const [busy, setBusy] = useState(() => !readCachedSync<SupportOverview>('/support-agent/overview'))
  const [error, setError] = useState('')

  const load = useCallback(async (force = false) => {
    if (force || !readCachedSync<SupportOverview>('/support-agent/overview')) setBusy(true)
    setError('')
    try {
      const response = force
        ? await api.get<SupportOverview>('/support-agent/overview')
        : await cachedGet<SupportOverview>('/support-agent/overview', undefined, 30_000)
      setData(response.data)
    } catch (failure) {
      if (force || !readCachedSync<SupportOverview>('/support-agent/overview')) {
        setData(null)
        setError(messageForError(failure))
      }
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => { void load(false) }, [load])

  const metrics = [
    { label: 'Open tickets', value: data?.openTickets, note: 'Waiting for a response', icon: <Headphones/>, tone: 'blue' },
    { label: 'Assigned tickets', value: data?.assignedTickets, note: 'In your active queue', icon: <ListChecks/>, tone: 'teal' },
    { label: 'In progress', value: data?.inProgressTickets, note: 'Currently being handled', icon: <Clock3/>, tone: 'amber' },
    { label: 'Resolved tickets', value: data?.resolvedTickets, note: 'Resolved or closed', icon: <CheckCircle2/>, tone: 'green' },
    { label: 'High priority', value: data?.highPriorityTickets, note: 'Needs timely attention', icon: <AlertCircle/>, tone: 'rose' },
    { label: 'Average first response', value: duration(data?.averageResponseMinutes ?? null), note: 'From ticket creation to first response', icon: <Timer/>, tone: 'violet' },
    { label: 'Average resolution', value: duration(data?.averageResolutionMinutes ?? null), note: 'From ticket creation to resolution', icon: <TrendingUp/>, tone: 'blue' },
  ]

  return <section className="support-overview">
    <header className="support-overview-heading">
      <div><span className="eyebrow">SUPPORT / OVERVIEW</span><h1>Good to see you, {user.fullName.split(' ')[0]}.</h1><p>Your current ticket workload, response pace and resolved cases.</p></div>
      <button className="button button-quiet" type="button" onClick={() => void load(true)} disabled={busy}><RefreshCw size={14}/>{busy ? 'Updating…' : 'Refresh'}</button>
    </header>
    {error && <div className="support-overview-error" role="alert"><AlertCircle size={16}/><span>{error}</span><button type="button" onClick={() => void load(true)}>Try again</button></div>}
    <section className="support-overview-section">
      <header><div><h2>My ticket workload</h2><p>Counts and timing use tickets currently assigned to your account.</p></div><span className="support-overview-live"><i/>LIVE DATA</span></header>
      <div className="support-overview-grid">{metrics.map(metric => <article className="support-overview-card" key={metric.label}>
        <span className={`support-overview-icon ${metric.tone}`}>{metric.icon}</span>
        <div><small>{metric.label}</small><strong>{busy ? '—' : metric.value ?? 0}</strong><span>{metric.note}</span></div>
      </article>)}</div>
    </section>
    <section className="support-overview-lower">
      <article className="support-overview-panel">
        <header><div><h2>Work queue</h2><p>Jump into the next ticket that needs attention.</p></div><Headphones size={17}/></header>
        <button type="button" onClick={() => onNavigate('assigned-tickets')}><span className="support-queue-icon"><ListChecks size={17}/></span><span><b>Assigned tickets</b><small>Open your active queue</small></span><strong>{busy ? '—' : data?.assignedTickets ?? 0}</strong><ArrowRight size={15}/></button>
        <button type="button" onClick={() => onNavigate('escalations')}><span className="support-queue-icon priority"><AlertCircle size={17}/></span><span><b>High priority</b><small>Review tickets needing timely attention</small></span><strong>{busy ? '—' : data?.highPriorityTickets ?? 0}</strong><ArrowRight size={15}/></button>
      </article>
      <article className="support-overview-panel support-overview-note">
        <header><div><h2>Response and resolution</h2><p>Average time is calculated from recorded ticket timestamps.</p></div><Timer size={17}/></header>
        <div className="support-timing-row"><span className="support-timing-icon"><MessageSquareText size={16}/></span><div><b>First response</b><small>Created to first recorded agent response</small></div><strong>{busy ? '—' : duration(data?.averageResponseMinutes ?? null)}</strong></div>
        <div className="support-timing-row"><span className="support-timing-icon resolved"><UserRoundCheck size={16}/></span><div><b>Resolution time</b><small>Created to resolved or closed</small></div><strong>{busy ? '—' : duration(data?.averageResolutionMinutes ?? null)}</strong></div>
        <p className="support-overview-footnote">A dash means there are not enough recorded timestamps to calculate an average yet.</p>
      </article>
    </section>
  </section>
}
