import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BadgeCheck,
  Briefcase,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react'
import { api, type Page, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import {
  formatExperience,
  formatMoney,
  initialsOf,
  type HomepageMeta,
  type PublicCategory,
  type PublicProvider,
} from './homepageData'
import { type SiteLanguage } from './homepageI18n'
import './provider-search.css'

export default function ProviderSearchPage() {
  const [params, setParams] = useSearchParams()
  const [lang, setLang] = useState<SiteLanguage>(() => (localStorage.getItem('bb_lang') === 'bn' ? 'bn' : 'en'))
  useEffect(() => {
    localStorage.setItem('bb_lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const bn = lang === 'bn'

  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [query, setQuery] = useState(() => params.get('q') || '')
  const [debouncedQuery, setDebouncedQuery] = useState(query)
  const [category, setCategory] = useState(() => params.get('category') || '')
  const [locationId, setLocationId] = useState(() => params.get('locationId') || localStorage.getItem('bb_division_id') || '')
  const [skill, setSkill] = useState(() => params.get('skill') || '')
  const [minRating, setMinRating] = useState(() => params.get('minRating') || '')
  const [minExp, setMinExp] = useState(() => params.get('minExp') || '')
  const [availableOnly, setAvailableOnly] = useState(() => params.get('availableOnly') === 'true')
  const [verifiedOnly, setVerifiedOnly] = useState(() => params.get('verifiedOnly') !== 'false')
  const [page, setPage] = useState(0)

  const [categories, setCategories] = useState<PublicCategory[]>([])
  const [divisions, setDivisions] = useState<PublicLocation[]>([])
  const [meta, setMeta] = useState<HomepageMeta | null>(null)
  const [items, setItems] = useState<PublicProvider[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const id = window.setTimeout(() => { setDebouncedQuery(query.trim()); setPage(0) }, 220)
    return () => window.clearTimeout(id)
  }, [query])

  useEffect(() => {
    let live = true
    Promise.allSettled([
      api.get<PublicCategory[]>('/categories'),
      api.get<PublicLocation[]>('/locations', { params: { level: 'DIVISION' } }),
      api.get<HomepageMeta>('/public/homepage-meta'),
    ]).then(([catRes, divRes, metaRes]) => {
      if (!live) return
      if (catRes.status === 'fulfilled') setCategories(catRes.value.data.filter((c) => !c.parentId))
      if (divRes.status === 'fulfilled') setDivisions(divRes.value.data)
      if (metaRes.status === 'fulfilled') setMeta(metaRes.value.data)
    })
    return () => { live = false }
  }, [])

  useEffect(() => {
    const next = new URLSearchParams()
    if (debouncedQuery) next.set('q', debouncedQuery)
    if (category) next.set('category', category)
    if (locationId) next.set('locationId', locationId)
    if (skill) next.set('skill', skill)
    if (minRating) next.set('minRating', minRating)
    if (minExp) next.set('minExp', minExp)
    if (availableOnly) next.set('availableOnly', 'true')
    if (!verifiedOnly) next.set('verifiedOnly', 'false')
    setParams(next, { replace: true })
  }, [debouncedQuery, category, locationId, skill, minRating, minExp, availableOnly, verifiedOnly, setParams])

  useEffect(() => {
    let live = true
    setLoading(true)
    api.get<Page<PublicProvider>>('/providers/search', {
      params: {
        ...(debouncedQuery ? { q: debouncedQuery } : {}),
        ...(category ? { category } : {}),
        ...(locationId ? { locationId } : {}),
        ...(skill.trim() ? { skill: skill.trim() } : {}),
        ...(minRating ? { minRating: Number(minRating) } : {}),
        ...(minExp ? { minExperienceMonths: Number(minExp) } : {}),
        availableOnly,
        verifiedOnly,
        page,
        size: 12,
      },
    })
      .then(({ data }) => {
        if (!live) return
        setItems(data.content)
        setTotalElements(data.totalElements)
        setTotalPages(data.totalPages)
      })
      .catch(() => {
        if (live) { setItems([]); setTotalElements(0) }
      })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [debouncedQuery, category, locationId, skill, minRating, minExp, availableOnly, verifiedOnly, page])

  const hasFilters = useMemo(
    () => Boolean(debouncedQuery || category || locationId || skill || minRating || minExp || availableOnly || !verifiedOnly),
    [debouncedQuery, category, locationId, skill, minRating, minExp, availableOnly, verifiedOnly],
  )

  function clearFilters() {
    setQuery(''); setDebouncedQuery(''); setCategory(''); setLocationId('')
    setSkill(''); setMinRating(''); setMinExp(''); setAvailableOnly(false)
    setVerifiedOnly(true); setPage(0)
  }

  return (
    <div className={`bb-site${bn ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        divisionId={locationId}
        onChangeDivision={(id) => { setLocationId(id); setPage(0) }}
        onOpenAuth={(mode) => setAuthMode(mode)}
        announcements={meta?.announcements || []}
      />

      <main className="bb-container ps-main">
        <div className="ps-head">
          <div>
            <h1>{bn ? 'দক্ষ প্রোভাইডার খুঁজুন' : 'Find Professionals'}</h1>
            <p>{bn ? 'এলাকা, দক্ষতা ও রেটিং অনুযায়ী যাচাইকৃত টেকনিশিয়ান খুঁজুন।' : 'Browse verified technicians by category, location, skills, and track record.'}</p>
          </div>
          <span className="ps-count">{loading ? '…' : `${totalElements} ${bn ? 'জন' : totalElements === 1 ? 'provider' : 'providers'}`}</span>
        </div>

        <div className="ps-toolbar">
          <label className="ps-search">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={bn ? 'নাম, দক্ষতা বা এলাকা লিখুন…' : 'Search by name, skill, or area…'}
              aria-label="Search providers"
            />
            {query && (
              <button type="button" className="bb-link-btn" onClick={() => setQuery('')} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </label>
          <button type="button" className="bb-btn bb-btn-outline bb-btn-sm ps-filter-btn" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal size={15} /> {bn ? 'ফিল্টার' : 'Filters'}
          </button>
        </div>

        <div className="ps-layout">
          {filtersOpen && <button type="button" className="ps-scrim" onClick={() => setFiltersOpen(false)} aria-label="Close filters" />}
          <aside className={`ps-filters${filtersOpen ? ' is-open' : ''}`} aria-label="Provider filters">
            <div className="ps-filters-head">
              <span>{bn ? 'ফিল্টার' : 'Filters'}</span>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                {hasFilters && <button type="button" className="sl-clear-btn" onClick={clearFilters}>{bn ? 'সব মুছুন' : 'Reset'}</button>}
                <button type="button" className="bb-icon-btn ps-filters-close" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                  <X size={16} />
                </button>
              </div>
            </div>

            <fieldset className="ps-group">
              <legend>{bn ? 'সেবার ক্যাটাগরি' : 'Category'}</legend>
              <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(0) }}>
                <option value="">{bn ? 'সব ক্যাটাগরি' : 'All categories'}</option>
                {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </fieldset>

            <fieldset className="ps-group">
              <legend>{bn ? 'এলাকা' : 'Service location'}</legend>
              <select value={locationId} onChange={(e) => { setLocationId(e.target.value); setPage(0) }}>
                <option value="">{bn ? 'সব বিভাগ' : 'All divisions'}</option>
                {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </fieldset>

            <fieldset className="ps-group">
              <legend>{bn ? 'দক্ষতা' : 'Skills'}</legend>
              <input
                type="text"
                value={skill}
                onChange={(e) => { setSkill(e.target.value); setPage(0) }}
                placeholder={bn ? 'যেমন: এসি, ওয়্যারিং…' : 'e.g. AC, wiring, leak'}
              />
            </fieldset>

            <fieldset className="ps-group">
              <legend>{bn ? 'ন্যূনতম রেটিং' : 'Rating'}</legend>
              <select value={minRating} onChange={(e) => { setMinRating(e.target.value); setPage(0) }}>
                <option value="">{bn ? 'যেকোনো রেটিং' : 'Any rating'}</option>
                <option value="4.5">4.5+</option>
                <option value="4">4.0+</option>
                <option value="3">3.0+</option>
              </select>
            </fieldset>

            <fieldset className="ps-group">
              <legend>{bn ? 'অভিজ্ঞতা' : 'Experience'}</legend>
              <select value={minExp} onChange={(e) => { setMinExp(e.target.value); setPage(0) }}>
                <option value="">{bn ? 'যেকোনো অভিজ্ঞতা' : 'Any experience'}</option>
                <option value="3">{bn ? '৩+ মাস' : '3+ months'}</option>
                <option value="6">{bn ? '৬+ মাস' : '6+ months'}</option>
                <option value="12">{bn ? '১+ বছর' : '1+ year'}</option>
                <option value="24">{bn ? '২+ বছর' : '2+ years'}</option>
              </select>
            </fieldset>

            <fieldset className="ps-group">
              <legend>{bn ? 'অবস্থা' : 'Status'}</legend>
              <label className="ps-check">
                <input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setPage(0) }} />
                <span>{bn ? 'শুধু এখন উপলব্ধ' : 'Available now'}</span>
              </label>
              <label className="ps-check">
                <input type="checkbox" checked={verifiedOnly} onChange={(e) => { setVerifiedOnly(e.target.checked); setPage(0) }} />
                <span>{bn ? 'শুধু যাচাইকৃত প্রোভাইডার' : 'Verified only'}</span>
              </label>
            </fieldset>
          </aside>

          <section aria-live="polite">
            {loading ? (
              <div className="ps-grid">
                {Array.from({ length: 6 }, (_, i) => <div key={i} className="sl-skeleton" style={{ height: 240 }} />)}
              </div>
            ) : items.length > 0 ? (
              <>
                <div className="ps-grid">
                  {items.map((pro) => (
                    <article key={pro.id} className="ps-card">
                      <div className="ps-card-top">
                        <span className="ps-avatar-wrap">
                          <span className="bb-pro-avatar">
                            {pro.photoUrl ? <img src={pro.photoUrl} alt={pro.displayName} /> : initialsOf(pro.displayName)}
                          </span>
                          <span
                            className={`ps-avail-dot${pro.bookingAvailable ? ' is-on' : ''}`}
                            title={pro.bookingAvailable ? 'Available' : 'Unavailable'}
                          />
                        </span>
                        <div className="ps-id">
                          <div className="bb-pro-name-row">
                            <h2>{pro.displayName}</h2>
                            {pro.verified && (
                              <span className="bb-verified-chip">
                                <BadgeCheck size={12} /> {bn ? 'যাচাইকৃত' : 'Verified'}
                              </span>
                            )}
                          </div>
                          <small>
                            {formatExperience(pro.experienceMonths, lang, pro.yearsOfExperience)} ·{' '}
                            {pro.bookingAvailable ? (bn ? 'উপলব্ধ' : 'Available') : (bn ? 'ব্যস্ত' : 'Unavailable')}
                          </small>
                        </div>
                      </div>

                      <div className="ps-stats">
                        <span>
                          <Star size={14} className={pro.averageRating != null ? 'bb-star-icon' : ''} />
                          {pro.averageRating != null
                            ? `${pro.averageRating.toFixed(1)} (${pro.reviewCount})`
                            : (bn ? 'নতুন' : 'No reviews')}
                        </span>
                        <span>
                          <Briefcase size={14} />
                          {pro.completedJobs} {bn ? 'কাজ' : pro.completedJobs === 1 ? 'job' : 'jobs'}
                        </span>
                      </div>

                      {pro.skills.length > 0 && (
                        <div className="ps-skills">
                          {pro.skills.slice(0, 3).map((s) => (
                            <span key={s} className="bb-tag">{s}</span>
                          ))}
                        </div>
                      )}

                      <div className="ps-coverage">
                        <MapPin size={13} />
                        <span>
                          {pro.serviceAreas.length > 0
                            ? pro.serviceAreas.slice(0, 3).join(', ') + (pro.serviceAreas.length > 3 ? ` +${pro.serviceAreas.length - 3}` : '')
                            : (bn ? 'এলাকা যুক্ত হয়নি' : 'Service areas pending')}
                        </span>
                      </div>

                      <footer className="ps-foot">
                        <div className="ps-price">
                          <small>{bn ? 'শুরুর মূল্য' : 'Starting price'}</small>
                          <strong>
                            {pro.startingServicePrice != null
                              ? `৳${formatMoney(pro.startingServicePrice, lang)}`
                              : (bn ? 'কোটেশন' : 'On request')}
                          </strong>
                        </div>
                        <Link className="bb-btn bb-btn-outline bb-btn-sm" to={`/providers/${pro.id}`}>
                          {bn ? 'প্রোফাইল দেখুন' : 'View Profile'}
                        </Link>
                      </footer>
                    </article>
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav className="sl-pagination" aria-label="Pagination">
                    <button type="button" className="bb-btn bb-btn-outline bb-btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                      {bn ? 'আগের' : 'Previous'}
                    </button>
                    <span>{page + 1} / {totalPages}</span>
                    <button type="button" className="bb-btn bb-btn-outline bb-btn-sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
                      {bn ? 'পরের' : 'Next'}
                    </button>
                  </nav>
                )}
              </>
            ) : (
              <div className="bb-empty-card">
                <BadgeCheck size={22} />
                <b>{bn ? 'কোনো প্রোভাইডার পাওয়া যায়নি' : 'No matching professionals found'}</b>
                <p>
                  {bn
                    ? 'যাচাইকৃত প্রোভাইডাররা সক্রিয় হলেই এখানে স্বয়ংক্রিয়ভাবে দেখা যাবে।'
                    : 'Only approved provider accounts appear here. Try broadening your filters or check back as onboarding completes.'}
                </p>
                {hasFilters && (
                  <button type="button" className="bb-btn bb-btn-outline bb-btn-sm" onClick={clearFilters}>
                    {bn ? 'ফিল্টার মুছুন' : 'Reset filters'}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <CustomerFooter lang={lang} siteInfo={meta?.siteInfo} />

      {authMode && <CustomerAuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
