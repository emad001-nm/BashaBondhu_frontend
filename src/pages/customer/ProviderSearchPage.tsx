import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BadgeCheck,
  ChevronDown,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react'
import { cachedGet, prefetchGet, readCachedSync, type Page, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import professionalsBannerImg from '../../assets/professionals-banner.webp'
import {
  cloudinaryUrl,
  formatExperience,
  formatMoney,
  initialsOf,
  type HomepageMeta,
  type PublicCategory,
  type PublicProvider,
} from './homepageData'
import { type SiteLanguage } from './homepageI18n'
import './provider-search.css'

type ProviderSort = 'rating' | 'jobs' | 'experience' | 'price'

const RATING_PRESETS = [
  { value: '5', labelEn: '5★ & above', labelBn: '৫★ ও উপরে' },
  { value: '4', labelEn: '4★ & above', labelBn: '৪★ ও উপরে' },
  { value: '3', labelEn: '3★ & above', labelBn: '৩★ ও উপরে' },
]

const EXP_PRESETS = [
  { value: '12', labelEn: '1+ year', labelBn: '১+ বছর' },
  { value: '36', labelEn: '3+ years', labelBn: '৩+ বছর' },
  { value: '60', labelEn: '5+ years', labelBn: '৫+ বছর' },
]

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
  const [sortBy, setSortBy] = useState<ProviderSort>('rating')
  const [page, setPage] = useState(0)

  const [categories, setCategories] = useState<PublicCategory[]>(() => {
    const c = readCachedSync<PublicCategory[]>('/categories')
    return c ? c.filter((item) => !item.parentId) : []
  })
  const [divisions, setDivisions] = useState<PublicLocation[]>(() => readCachedSync<PublicLocation[]>('/locations', { level: 'DIVISION' }) || [])
  const [meta, setMeta] = useState<HomepageMeta | null>(() => readCachedSync<HomepageMeta>('/public/homepage-meta'))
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
      cachedGet<PublicCategory[]>('/categories', undefined, 5 * 60_000),
      cachedGet<PublicLocation[]>('/locations', { level: 'DIVISION' }, 10 * 60_000),
      cachedGet<HomepageMeta>('/public/homepage-meta', undefined, 2 * 60_000),
    ]).then(([catRes, divRes, metaRes]) => {
      if (!live) return
      if (catRes.status === 'fulfilled') setCategories(catRes.value.data.filter((c) => !c.parentId))
      if (divRes.status === 'fulfilled') setDivisions(divRes.value.data)
      if (metaRes.status === 'fulfilled') setMeta(metaRes.value.data)
    })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (!locationId) {
      localStorage.removeItem('bb_service_location')
      localStorage.removeItem('bb_district_id')
      return
    }
    localStorage.setItem('bb_service_location', locationId)
    if (locationId === localStorage.getItem('bb_division_id') || divisions.some((division) => division.id === locationId)) {
      localStorage.setItem('bb_division_id', locationId)
      localStorage.removeItem('bb_district_id')
    } else if (divisions.length) {
      localStorage.setItem('bb_district_id', locationId)
    }
  }, [locationId, divisions])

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
    const reqParams = {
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
    }
    const cached = readCachedSync<Page<PublicProvider>>('/providers/search', reqParams)
    if (cached) {
      setItems(cached.content)
      setTotalElements(cached.totalElements)
      setTotalPages(cached.totalPages)
      setLoading(false)
    } else {
      setLoading(true)
    }
    cachedGet<Page<PublicProvider>>('/providers/search', reqParams, 60_000)
      .then(({ data }) => {
        if (!live) return
        setItems(data.content)
        setTotalElements(data.totalElements)
        setTotalPages(data.totalPages)
      })
      .catch(() => {
        if (live && !cached) { setItems([]); setTotalElements(0) }
      })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [debouncedQuery, category, locationId, skill, minRating, minExp, availableOnly, verifiedOnly, page])

  const sortedItems = useMemo(() => {
    const list = [...items]
    if (sortBy === 'rating') {
      list.sort((a, b) => (b.averageRating ?? -1) - (a.averageRating ?? -1))
    } else if (sortBy === 'jobs') {
      list.sort((a, b) => b.completedJobs - a.completedJobs)
    } else if (sortBy === 'experience') {
      list.sort((a, b) => ((b.yearsOfExperience ?? 0) * 12 || b.experienceMonths) - ((a.yearsOfExperience ?? 0) * 12 || a.experienceMonths))
    } else if (sortBy === 'price') {
      list.sort((a, b) => (a.startingServicePrice ?? Number.MAX_SAFE_INTEGER) - (b.startingServicePrice ?? Number.MAX_SAFE_INTEGER))
    }
    return list
  }, [items, sortBy])

  const hasFilters = useMemo(
    () => Boolean(debouncedQuery || category || locationId || skill || minRating || minExp || availableOnly || !verifiedOnly),
    [debouncedQuery, category, locationId, skill, minRating, minExp, availableOnly, verifiedOnly],
  )

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    setDebouncedQuery(query.trim())
    setPage(0)
  }

  function clearFilters() {
    setQuery(''); setDebouncedQuery(''); setCategory(''); setLocationId('')
    setSkill(''); setMinRating(''); setMinExp(''); setAvailableOnly(false)
    setVerifiedOnly(true); setSortBy('rating'); setPage(0)
  }

  return (
    <div className={`bb-site${bn ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        divisionId={divisions.some((division) => division.id === locationId) ? locationId : localStorage.getItem('bb_division_id') || ''}
        onChangeDivision={(id) => { setLocationId(id); localStorage.setItem('bb_division_id', id); localStorage.setItem('bb_service_location', id); localStorage.removeItem('bb_district_id'); setPage(0) }}
        onOpenAuth={(mode) => setAuthMode(mode)}
        announcements={meta?.announcements || []}
      />

      <main>
        {/* 1. Deep Navy "Find Professionals" Banner */}
        <section className="ps-hero">
          <div className="ps-hero-bg" aria-hidden="true">
            <img src={professionalsBannerImg} alt="" decoding="async" />
            <div className="ps-hero-scrim" />
          </div>
          <div className="bb-container ps-hero-inner">
            <h1>{bn ? 'দক্ষ টেকনিশিয়ান খুঁজুন' : 'Find Professionals'}</h1>
            <p>{bn ? 'যাচাইকৃত ও অভিজ্ঞ টেকনিশিয়ানদের মধ্য থেকে বেছে নিন' : 'Choose from verified and experienced professionals'}</p>
          </div>
        </section>

        {/* 2. Unified Horizontal Search & Filter Bar */}
        <section className="bb-container ps-search-wrap">
          <form className="ps-unified-bar" onSubmit={handleSearchSubmit}>
            <label className="ps-u-select">
              <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(0) }} aria-label="Category">
                <option value="">{bn ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
                {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
              <ChevronDown size={14} />
            </label>

            <label className="ps-u-select">
              <select value={minRating} onChange={(e) => { setMinRating(e.target.value); setPage(0) }} aria-label="Rating">
                <option value="">{bn ? 'রেটিং' : 'Rating'}</option>
                <option value="5">5★</option>
                <option value="4">4★ &amp; above</option>
                <option value="3">3★ &amp; above</option>
              </select>
              <ChevronDown size={14} />
            </label>

            <label className="ps-u-select">
              <select value={minExp} onChange={(e) => { setMinExp(e.target.value); setPage(0) }} aria-label="Experience">
                <option value="">{bn ? 'অভিজ্ঞতা' : 'Experience'}</option>
                <option value="12">{bn ? '১+ বছর' : '1+ year'}</option>
                <option value="36">{bn ? '৩+ বছর' : '3+ years'}</option>
                <option value="60">{bn ? '৫+ বছর' : '5+ years'}</option>
              </select>
              <ChevronDown size={14} />
            </label>

            <label className="ps-u-field">
              <Search size={15} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={bn ? 'নাম বা দক্ষতা…' : 'Search name or skill…'}
                aria-label="Search providers"
              />
              {query && (
                <button type="button" className="bb-link-btn" onClick={() => setQuery('')} aria-label="Clear search">
                  <X size={14} />
                </button>
              )}
            </label>

            <button type="submit" className="ps-u-btn">
              {bn ? 'খুঁজুন' : 'Search'}
            </button>

            <button type="button" className="bb-btn bb-btn-outline ps-filter-btn" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal size={15} /> {bn ? 'ফিল্টার' : 'Filters'}
            </button>
          </form>
        </section>

        {/* 3. Main Layout: Sidebar + 2-Column Horizontal Provider Cards */}
        <section className="bb-container ps-main">
          <div className="ps-layout">
            {filtersOpen && <button type="button" className="ps-scrim" onClick={() => setFiltersOpen(false)} aria-label="Close filters" />}
            <aside className={`ps-filters${filtersOpen ? ' is-open' : ''}`} aria-label="Filter By">
              <div className="ps-filters-head">
                <h2>{bn ? 'ফিল্টার করুন' : 'Filter By'}</h2>
                <button type="button" className="bb-icon-btn ps-filters-close" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                  <X size={16} />
                </button>
              </div>

              <fieldset className="ps-group">
                <legend>{bn ? 'যাচাইকরণ' : 'Verification'}</legend>
                <label className="ps-check">
                  <input type="checkbox" checked={verifiedOnly} onChange={(e) => { setVerifiedOnly(e.target.checked); setPage(0) }} />
                  <span>{bn ? 'শুধু যাচাইকৃত' : 'Verified Only'}</span>
                </label>
                <label className="ps-check">
                  <input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setPage(0) }} />
                  <span>{bn ? 'এখন উপলব্ধ' : 'Available Now'}</span>
                </label>
              </fieldset>

              <fieldset className="ps-group">
                <legend>{bn ? 'এলাকা' : 'Location'}</legend>
                <label className="ps-select-wrap">
                  <select value={locationId} onChange={(e) => { setLocationId(e.target.value); setPage(0) }}>
                    <option value="">{bn ? 'সব বিভাগ' : 'All Divisions'}</option>
                    {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </fieldset>

              <fieldset className="ps-group">
                <legend>{bn ? 'রেটিং' : 'Rating'}</legend>
                <div className="ps-check-list">
                  {RATING_PRESETS.map((preset) => (
                    <label key={preset.value} className="ps-check">
                      <input
                        type="checkbox"
                        checked={minRating === preset.value}
                        onChange={() => { setMinRating((cur) => (cur === preset.value ? '' : preset.value)); setPage(0) }}
                      />
                      <span className="ps-rating-opt">
                        <b>{bn ? preset.labelBn.split(' ')[0] : preset.value}</b>
                        <Star size={13} className="bb-star-icon" />
                        {bn ? 'ও উপরে' : '& above'}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="ps-group">
                <legend>{bn ? 'অভিজ্ঞতা' : 'Experience'}</legend>
                <div className="ps-check-list">
                  {EXP_PRESETS.map((preset) => (
                    <label key={preset.value} className="ps-check">
                      <input
                        type="checkbox"
                        checked={minExp === preset.value}
                        onChange={() => { setMinExp((cur) => (cur === preset.value ? '' : preset.value)); setPage(0) }}
                      />
                      <span>{bn ? preset.labelBn : preset.labelEn}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <button type="button" className="ps-reset-btn" onClick={clearFilters} disabled={!hasFilters && sortBy === 'rating'}>
                {bn ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
              </button>
            </aside>

            <section aria-live="polite">
              <div className="ps-results-top">
                <span className="ps-count">
                  {loading ? '…' : `${totalElements} ${bn ? 'জন টেকনিশিয়ান' : totalElements === 1 ? 'professional' : 'professionals'}`}
                </span>
                <label className="ps-sort">
                  <span>{bn ? 'সাজান:' : 'Sort by:'}</span>
                  <div className="ps-sort-box">
                    <select value={sortBy} onChange={(e) => setSortBy(e.target.value as ProviderSort)} aria-label="Sort professionals">
                      <option value="rating">{bn ? 'রেটিং' : 'Rating'}</option>
                      <option value="jobs">{bn ? 'বেশি কাজ সম্পন্ন' : 'Most Jobs'}</option>
                      <option value="experience">{bn ? 'অভিজ্ঞতা' : 'Experience'}</option>
                      <option value="price">{bn ? 'কম মূল্য' : 'Starting Price'}</option>
                    </select>
                    <ChevronDown size={14} />
                  </div>
                </label>
              </div>

              {loading ? (
                <div className="ps-grid">
                  {Array.from({ length: 4 }, (_, i) => <div key={i} className="ps-skeleton" />)}
                </div>
              ) : sortedItems.length > 0 ? (
                <>
                  <div className="ps-grid">
                    {sortedItems.map((pro) => (
                      <article key={pro.id} className="ps-card">
                        <div className="ps-card-portrait">
                          {pro.photoUrl ? (
                            <img src={cloudinaryUrl(pro.photoUrl, { width: 260, height: 300, crop: 'fill', gravity: 'face' })} alt={pro.displayName} loading="lazy" />
                          ) : (
                            <span>{initialsOf(pro.displayName)}</span>
                          )}
                          <span
                            className={`ps-avail-dot${pro.bookingAvailable ? ' is-on' : ''}`}
                            title={pro.bookingAvailable ? 'Available' : 'Unavailable'}
                          />
                        </div>

                        <div className="ps-card-info">
                          <div className="ps-name-row">
                            <h2>{pro.displayName}</h2>
                            {pro.verified && <BadgeCheck size={16} className="ps-verified-ico" aria-label="Verified" />}
                          </div>

                          <small className="ps-specialty">
                            {pro.categories[0] || pro.skills[0] || formatExperience(pro.experienceMonths, lang, pro.yearsOfExperience)}
                          </small>

                          <div className="ps-rating-row">
                            <Star size={14} className={pro.averageRating != null ? 'bb-star-icon' : ''} />
                            {pro.averageRating != null ? (
                              <>
                                <b>{pro.averageRating.toFixed(1)}</b>
                                <span>({pro.reviewCount})</span>
                              </>
                            ) : (
                              <span>{bn ? 'নতুন' : 'New'}</span>
                            )}
                            <span className="ps-dot">|</span>
                            <span>{pro.completedJobs} {bn ? 'কাজ' : 'jobs'}</span>
                          </div>

                          <div className="ps-area-row">
                            <MapPin size={13} />
                            <span>{pro.serviceAreas.slice(0, 2).join(', ') || (bn ? 'এলাকা যুক্ত হয়নি' : 'Areas pending')}</span>
                          </div>

                          <div className="ps-card-foot">
                            <div className="ps-price">
                              <strong>
                                {pro.startingServicePrice != null
                                  ? `৳${formatMoney(pro.startingServicePrice, lang)}+`
                                  : (bn ? 'কোটেশন' : 'Quote')}
                              </strong>
                              <small>{bn ? 'শুরু' : 'starting'}</small>
                            </div>
                            <Link
                              className="ps-view-btn"
                              to={`/providers/${pro.id}`}
                              onMouseEnter={() => prefetchGet(`/providers/${pro.id}/profile`, undefined, 120_000)}
                            >
                              {bn ? 'প্রোফাইল দেখুন' : 'View Profile'}
                            </Link>
                          </div>
                        </div>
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
                      {bn ? 'ফিল্টার মুছুন' : 'Reset Filters'}
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        </section>
      </main>

      <CustomerFooter lang={lang} siteInfo={meta?.siteInfo} />

      {authMode && <CustomerAuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
