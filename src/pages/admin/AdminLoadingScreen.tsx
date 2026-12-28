import { Bell, Search } from 'lucide-react'

export default function AdminLoadingScreen() {
  return <main className="admin-loading-screen" role="status" aria-live="polite" aria-label="Loading admin workspace">
    <aside className="admin-loading-sidebar" aria-hidden="true">
      <div className="admin-loading-brand"><span>B</span><i/></div>
      <div className="admin-loading-profile"><i/><span><b/><small/></span></div>
      <div className="admin-loading-nav-label"/>
      <div className="admin-loading-nav">
        {Array.from({ length: 8 }, (_, index) => <i className={index === 0 ? 'active' : ''} key={index}><b/><span/></i>)}
      </div>
      <div className="admin-loading-sidebar-foot"><i/><span/></div>
    </aside>
    <section className="admin-loading-main" aria-hidden="true">
      <header className="admin-loading-topbar"><div className="admin-loading-breadcrumb"><i/><span/><b/></div><div className="admin-loading-actions"><Search size={16}/><Bell size={16}/><i/></div></header>
      <div className="admin-loading-content">
        <div className="admin-loading-heading"><div><span/><b/></div><i/></div>
        <div className="admin-loading-metrics">{Array.from({ length: 4 }, (_, index) => <article key={index}><i/><span/><b/><small/></article>)}</div>
        <div className="admin-loading-panels"><article><header><b/><i/></header><div className="admin-loading-chart"><i/><i/><i/><i/><i/><i/><i/></div><footer><i/><i/><i/><i/></footer></article><article><header><b/><i/></header><div className="admin-loading-list">{Array.from({ length: 5 }, (_, index) => <i key={index}><b/><span/><small/></i>)}</div></article></div>
        <div className="admin-loading-table"><header><b/><i/><i/><i/></header>{Array.from({ length: 4 }, (_, index) => <i key={index}><b/><span/><span/><small/></i>)}</div>
      </div>
    </section>
    <span className="admin-loading-announcement">Loading admin workspace</span>
  </main>
}
