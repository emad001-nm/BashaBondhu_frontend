export default function CustomerHomeLoading() {
  return <main className="home-loading" role="status" aria-live="polite" aria-label="Loading BashaBondhu home page">
    <header className="home-loading-header" aria-hidden="true">
      <div className="home-loading-brand"><span>B</span><i/></div>
      <nav><i/><i/><i/><i/></nav>
      <div className="home-loading-actions"><i/><i/><b/></div>
    </header>
    <section className="home-loading-hero" aria-hidden="true">
      <div className="home-loading-hero-copy"><i/><b/><b/><span/><div className="home-loading-search"><i/><i/><i/></div><small/></div>
      <div className="home-loading-hero-art"><i/><b/><span/></div>
    </section>
    <section className="home-loading-section" aria-hidden="true">
      <header><div><i/><b/></div><span/></header>
      <div className="home-loading-categories">{Array.from({ length: 8 }, (_, index) => <article key={index}><i/><b/></article>)}</div>
    </section>
    <section className="home-loading-section home-loading-featured" aria-hidden="true">
      <header><div><i/><b/></div><span/></header>
      <div className="home-loading-services">{Array.from({ length: 4 }, (_, index) => <article key={index}><i/><b/><span/><small/></article>)}</div>
    </section>
    <span className="home-loading-announcement">Loading BashaBondhu home page</span>
  </main>
}
