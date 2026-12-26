import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { Monitor, Moon, Settings, Shield, Sun, X } from 'lucide-react'

export type DashboardPreferences = {
  version: 3
  color: 'default'|'brand'|'professional'|'teal'|'rose'|'purple'|'indigo'|'amber'|'emerald'|'cyan'|'slate'
  scheme: 'auto'|'light'|'dark'
  layout: 'futuristic'|'dense'|'classic'|'classy'|'compact'
  sidebar: 'light'|'navy'|'black'
}
export type DashboardPreferenceScope = 'all'|'individual'

export const defaultDashboardPreferences: DashboardPreferences = { version:3, color:'teal', scheme:'light', layout:'classic', sidebar:'navy' }
const preferenceKey = 'bb_admin_preferences'
const preferenceScopeKey = 'bb_dashboard_preference_scope'
export const dashboardPreferencesEvent = 'bb:dashboard-preferences'

function readScope(): DashboardPreferenceScope {
  return localStorage.getItem(preferenceScopeKey) === 'individual' ? 'individual' : 'all'
}

function readPreferences(roleKey: string): DashboardPreferences {
  try {
    const scope = readScope()
    const shared = JSON.parse(localStorage.getItem(preferenceKey) || '{}') as Partial<DashboardPreferences>
    const personal = JSON.parse(localStorage.getItem(`${preferenceKey}:${roleKey}`) || '{}') as Partial<DashboardPreferences>
    const roleSidebar = JSON.parse(localStorage.getItem(`${preferenceKey}:${roleKey}:sidebar`) || '{}') as Partial<Pick<DashboardPreferences,'sidebar'>>
    const saved = scope === 'individual' && personal.version === 3 ? personal : shared
    if (saved.version === 3) return { ...defaultDashboardPreferences, ...saved, sidebar: roleSidebar.sidebar || personal.sidebar || (roleKey === 'ADMIN' ? saved.sidebar : undefined) || defaultDashboardPreferences.sidebar }
    const rawColor = (saved as {color?:string}).color
    const color = rawColor === 'blue' ? 'brand' : rawColor === 'violet' ? 'purple' : rawColor
    return { ...defaultDashboardPreferences, color: (color || defaultDashboardPreferences.color) as DashboardPreferences['color'], layout: saved.layout || defaultDashboardPreferences.layout }
  } catch { return defaultDashboardPreferences }
}

export function useDashboardPreferences(roleKey = 'workspace') {
  const [scope,setScopeState] = useState<DashboardPreferenceScope>(readScope)
  const [preferences,setPreferences] = useState<DashboardPreferences>(()=>readPreferences(roleKey))
  useEffect(() => {
    const sync = () => {
      const nextScope = readScope()
      const next = readPreferences(roleKey)
      setScopeState(current => current === nextScope ? current : nextScope)
      setPreferences(current => JSON.stringify(current) === JSON.stringify(next) ? current : next)
    }
    window.addEventListener(dashboardPreferencesEvent,sync)
    window.addEventListener('storage',sync)
    return () => {
      window.removeEventListener(dashboardPreferencesEvent,sync)
      window.removeEventListener('storage',sync)
    }
  },[roleKey])
  useEffect(() => {
    const root = document.documentElement
    root.dataset.adminColor = preferences.color
    root.dataset.adminScheme = preferences.scheme
    root.dataset.adminLayout = preferences.layout
    root.dataset.adminSidebar = preferences.sidebar
    localStorage.setItem(scope === 'all' ? preferenceKey : `${preferenceKey}:${roleKey}`,JSON.stringify(preferences))
    localStorage.setItem(`${preferenceKey}:${roleKey}:sidebar`,JSON.stringify({sidebar:preferences.sidebar}))
    window.dispatchEvent(new Event(dashboardPreferencesEvent))
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const updateScheme = () => { root.dataset.adminEffectiveScheme = preferences.scheme === 'auto' ? (media.matches ? 'dark' : 'light') : preferences.scheme }
    updateScheme()
    media.addEventListener('change',updateScheme)
    return () => media.removeEventListener('change',updateScheme)
  },[preferences,roleKey,scope])
  const setScope = (nextScope: DashboardPreferenceScope) => {
    if (nextScope === scope) return
    if (nextScope === 'individual' && !localStorage.getItem(`${preferenceKey}:${roleKey}`)) {
      localStorage.setItem(`${preferenceKey}:${roleKey}`,JSON.stringify(preferences))
    }
    localStorage.setItem(preferenceScopeKey,nextScope)
    setScopeState(nextScope)
    setPreferences(readPreferences(roleKey))
    window.dispatchEvent(new Event(dashboardPreferencesEvent))
  }
  return [preferences,setPreferences,scope,setScope] as const
}

const colors: {id:DashboardPreferences['color'];label:string;swatch:string}[] = [
  {id:'default',label:'Default',swatch:'#c6a126'},{id:'brand',label:'Brand',swatch:'#2389cf'},{id:'professional',label:'Professional',swatch:'#252a32'},
  {id:'teal',label:'Teal',swatch:'#119b8e'},{id:'rose',label:'Rose',swatch:'#e11d48'},{id:'purple',label:'Purple',swatch:'#9333ea'},
  {id:'indigo',label:'Indigo',swatch:'#4f46e5'},{id:'amber',label:'Amber',swatch:'#f59e0b'},{id:'emerald',label:'Emerald',swatch:'#10b981'},
  {id:'cyan',label:'Cyan',swatch:'#06b6d4'},{id:'slate',label:'Slate',swatch:'#64748b'},
]
const layouts: {id:DashboardPreferences['layout'];label:string}[] = [{id:'futuristic',label:'Futuristic'},{id:'dense',label:'Dense'},{id:'classic',label:'Classic'},{id:'classy',label:'Classy'},{id:'compact',label:'Compact'}]

export function DashboardAppearancePanel({preferences,onChange,scope,onScopeChange,onClose}:{preferences:DashboardPreferences;onChange:Dispatch<SetStateAction<DashboardPreferences>>;scope:DashboardPreferenceScope;onScopeChange:(scope:DashboardPreferenceScope)=>void;onClose:()=>void}) {
  return <><button className="settings-scrim" aria-label="Close appearance settings" onClick={onClose}/><aside className="settings-panel" aria-label="Dashboard appearance settings">
    <div className="settings-panel-head"><div><span className="eyebrow">PERSONALIZE WORKSPACE</span><h2><Settings size={17}/>Appearance</h2></div><button className="icon-button" onClick={onClose} aria-label="Close settings"><X size={18}/></button></div>
    <section className="settings-section"><h3>APPLY CHANGES TO</h3><div className="scheme-options preference-scope-options"><button type="button" className={scope==='all'?'scheme-choice selected':'scheme-choice'} onClick={()=>onScopeChange('all')}>All dashboards</button><button type="button" className={scope==='individual'?'scheme-choice selected':'scheme-choice'} onClick={()=>onScopeChange('individual')}>This dashboard only</button></div></section>
    <section className="settings-section"><h3>COLOR</h3><div className="theme-grid">{colors.map(color=><button type="button" key={color.id} className={preferences.color===color.id?'theme-choice selected':'theme-choice'} onClick={()=>onChange({...preferences,color:color.id})}><i style={{background:color.swatch}}/>{color.label}</button>)}</div></section>
    <section className="settings-section"><h3>SCHEME</h3><div className="scheme-options">{([{id:'auto',label:'Auto',icon:<Monitor size={14}/>},{id:'light',label:'Light',icon:<Sun size={14}/>},{id:'dark',label:'Dark',icon:<Moon size={14}/>} ] as const).map(item=><button type="button" key={item.id} className={preferences.scheme===item.id?'scheme-choice selected':'scheme-choice'} onClick={()=>onChange({...preferences,scheme:item.id})}>{item.icon}{item.label}</button>)}</div></section>
    <section className="settings-section"><h3>SIDEBAR · THIS ROLE</h3><div className="theme-grid sidebar-theme-grid">{([{id:'light',label:'White',swatch:'#fff'},{id:'navy',label:'Navy',swatch:'#142b4a'},{id:'black',label:'Black',swatch:'#15191f'}] as const).map(item=><button type="button" key={item.id} className={preferences.sidebar===item.id?'theme-choice selected':'theme-choice'} onClick={()=>onChange({...preferences,sidebar:item.id})}><i style={{background:item.swatch}}/>{item.label}</button>)}</div><p className="appearance-sidebar-note">Sidebar color is saved separately for each role.</p></section>
    <section className="settings-section"><h3>LAYOUT</h3><div className="layout-grid">{layouts.map(item=><button type="button" key={item.id} className={preferences.layout===item.id?'layout-choice selected':'layout-choice'} onClick={()=>onChange({...preferences,layout:item.id})}><span className={`layout-preview preview-${item.id}`}><i/><i/><i/><i/></span><b>{item.label}</b></button>)}</div></section>
    <button className="settings-reset" onClick={()=>onChange(defaultDashboardPreferences)}>Reset to default</button><div className="settings-note"><Shield size={15}/> Preference applies to your dashboards in this browser.</div>
  </aside></>
}
