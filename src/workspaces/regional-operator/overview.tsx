import { useCallback, useEffect, useState } from 'react'
import { Activity, AlertTriangle, CalendarClock, CheckCircle2, MapPin, RefreshCw, Users, Waypoints } from 'lucide-react'
import { api, cachedGet, readCachedSync } from '../../api'
import './overview.css'

type Overview={assignedDivisions:string[];assignedDistricts:string[];activeServiceAreas:number;availableProviders:number;pendingBookings:number;completedBookings:number;openComplaints:number;serviceCoveragePercent:number;assignedLocationCount:number}
type Props={user:{fullName:string};onNavigate:(key:string)=>void}
const cards=[
  {key:'areas',label:'Active service areas',icon:Waypoints,color:'teal',value:(d:Overview)=>d.activeServiceAreas,note:(d:Overview)=>`of ${d.assignedLocationCount} scoped service locations`},
  {key:'providers',label:'Available providers',icon:Users,color:'blue',value:(d:Overview)=>d.availableProviders,note:()=> 'Active and approved for service'},
  {key:'bookings',label:'Pending bookings',icon:CalendarClock,color:'amber',value:(d:Overview)=>d.pendingBookings,note:()=> 'Awaiting the next step'},
  {key:'bookings',label:'Completed bookings',icon:CheckCircle2,color:'green',value:(d:Overview)=>d.completedBookings,note:()=> 'In assigned locations'},
  {key:'complaints',label:'Open complaints',icon:AlertTriangle,color:'rose',value:(d:Overview)=>d.openComplaints,note:()=> 'Needs regional follow-up'},
]
const errorText=(failure:unknown)=>((failure as {response?:{data?:{message?:string}}})?.response?.data?.message)||'Regional overview could not be loaded.'

export default function RegionalOperatorOverview({user,onNavigate}:Props){
 const [data,setData]=useState<Overview|null>(()=>readCachedSync<Overview>('/regional-operator/overview'));const [busy,setBusy]=useState(()=>!readCachedSync<Overview>('/regional-operator/overview'));const [error,setError]=useState('')
 const load=useCallback(async(force=false)=>{if(force||!readCachedSync<Overview>('/regional-operator/overview'))setBusy(true);setError('');try{const response=force?await api.get<Overview>('/regional-operator/overview'):await cachedGet<Overview>('/regional-operator/overview',undefined,30_000);setData(response.data)}catch(failure){if(force||!readCachedSync<Overview>('/regional-operator/overview')){setData(null);setError(errorText(failure))}}finally{setBusy(false)}},[])
 useEffect(()=>{void load(false)},[load])
 const locations=data?[...data.assignedDivisions,...data.assignedDistricts]:[]
 return <main className="regional-overview">
  <header className="regional-overview-heading"><div><span className="regional-overview-eyebrow">REGIONAL OPERATIONS / OVERVIEW</span><h1>Your regional snapshot</h1><p>Hi {user.fullName.split(' ')[0]}, here’s what is happening across your assigned locations.</p></div><button onClick={()=>void load(true)} disabled={busy}><RefreshCw size={15}/>{busy?'Refreshing':'Refresh'}</button></header>
  {error&&<div className="regional-overview-error" role="alert">{error}<button onClick={()=>void load(true)}>Try again</button></div>}
  <section className="regional-scope-card"><span className="regional-scope-icon"><MapPin size={18}/></span><div className="regional-scope-copy"><strong>Assigned locations</strong><p>{data&&locations.length?locations.join(' · '):busy?'Loading assigned areas…':'No locations are assigned to this account yet.'}</p>{data&&<small>{data.assignedDivisions.length} divisions · {data.assignedDistricts.length} districts</small>}</div><button onClick={()=>onNavigate('locations')}>View locations</button></section>
  <div className="regional-section-heading"><div><h2>Operations at a glance</h2><p>Live totals for your assigned service area</p></div><span className="regional-live"><i/> CONNECTED DATA</span></div>
  <section className="regional-metrics">{cards.map(card=>{const Icon=card.icon;return <button className="regional-metric-card" key={card.label} onClick={()=>onNavigate(card.key)}><span className={`regional-metric-icon ${card.color}`}><Icon size={17}/></span><span className="regional-metric-label">{card.label}</span><strong>{busy?'—':data?card.value(data):'—'}</strong><small>{data?card.note(data):busy?'Loading regional data':'Unavailable'}</small></button>})}</section>
  <section className="regional-coverage-card"><div className="regional-coverage-top"><span className="regional-coverage-icon"><Activity size={17}/></span><div><h2>Service coverage</h2><p>Active covered locations within your assignment</p></div><strong>{busy?'—':`${data?.serviceCoveragePercent??0}%`}</strong></div><div className="regional-coverage-track"><span style={{width:`${busy?0:data?.serviceCoveragePercent??0}%`}}/></div><div className="regional-coverage-foot"><span>{data?.activeServiceAreas??0} active locations</span><button onClick={()=>onNavigate('coverage')}>Open coverage management</button></div></section>
  {!busy&&data&&locations.length===0&&<div className="regional-assignment-note">Ask an administrator to assign a division, district, or service area to this operator account.</div>}
 </main>
}
