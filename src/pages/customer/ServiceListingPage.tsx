import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BadgeCheck,
  ChevronDown,
  Clock3,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react'
import { cachedGet, type Page, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import { cloudinaryUrl, formatMoney, resolveCategoryIcon, type HomepageMeta, type PublicCategory } from './homepageData'
import type { SiteLanguage } from './homepageI18n'
import './service-listing.css'

type CatalogSort = 'POPULARITY' | 'PRICE_ASC' | 'PRICE_DESC' | 'RATING' | 'AVAILABILITY'

interface CatalogItem {
  id: string
  categorySlug: string
  categoryName: string
  parentCategorySlug: string
  parentCategoryName: string
  imageUrl: string | null
  iconKey: string | null
  name: string
  description: string
  pricingMethod: 'FIXED_PRICE' | 'STARTING_FROM' | 'QUOTATION_REQUIRED' | 'INSPECTION_REQUIRED'
  startingPrice: number | null
  estimatedMinutes: number | null
  warrantyEligible: boolean
  warrantyDurationDays: number | null
  averageRating: number | null
  reviewCount: number
  coverageStatus: 'ACTIVE' | 'COMING_SOON' | 'NOT_AVAILABLE' | 'UNSPECIFIED'
  availableProviders: number
  bookable: boolean
}

export default function ServiceListingPage() {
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
  const [subcategory, setSubcategory] = useState(() => params.get('subcategory') || '')
  const [divisionId, setDivisionId] = useState(() => params.get('divisionId') || localStorage.getItem('bb_division_id') || '')
  const [districtId, setDistrictId] = useState(() => params.get('districtId') || '')
  const [availableOnly, setAvailableOnly] = useState(() => params.get('availableOnly') === 'true')
  const [minPrice, setMinPrice] = useState(() => params.get('minPrice') || '')
  const [maxPrice, setMaxPrice] = useState(() => params.get('maxPrice') || '')
  const [minRating, setMinRating] = useState(() => params.get('minRating') || '')
  const [sort, setSort] = useState<CatalogSort>(() => (params.get('sort') as CatalogSort) || 'POPULARITY')
  const [page, setPage] = useState(0)

  const [allCategories, setAllCategories] = useState<PublicCategory[]>([])
  const [divisions, setDivisions] = useState<PublicLocation[]>([])
  const [districts, setDistricts] = useState<PublicLocation[]>([])
  const [meta, setMeta] = useState<HomepageMeta | null>(null)
  const [items, setItems] = useState<CatalogItem[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const id = window.setTimeout(() => { setDebouncedQuery(query.trim()); setPage(0) }, 350)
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
      if (catRes.status === 'fulfilled') setAllCategories(catRes.value.data)
      if (divRes.status === 'fulfilled') setDivisions(divRes.value.data)
      if (metaRes.status === 'fulfilled') setMeta(metaRes.value.data)
    })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (divisionId) {
      localStorage.setItem('bb_division_id', divisionId)
      localStorage.setItem('bb_service_location', districtId || divisionId)
    }
  }, [divisionId, districtId])

  useEffect(() => {
    let live = true
    setDistricts([])
    if (divisionId) {
      cachedGet<PublicLocation[]>('/locations', { level: 'DISTRICT', parentId: divisionId }, 10 * 60_000)
        .then(({ data }) => { if (live) setDistricts(data) })
        .catch(() => {})
    }
    return () => { live = false }
  }, [divisionId])

  const parentCategories = useMemo(() => allCategories.filter((c) => !c.parentId), [allCategories])
  const selectedParent = useMemo(() => parentCategories.find((c) => c.slug === category) || null, [parentCategories, category])
  const subcategories = useMemo(
    () => (selectedParent ? allCategories.filter((c) => c.parentId === selectedParent.id) : []),
    [allCategories, selectedParent],
  )

  useEffect(() => {
    const next = new URLSearchParams()
    if (debouncedQuery) next.set('q', debouncedQuery)
    if (category) next.set('category', category)
    if (subcategory) next.set('subcategory', subcategory)
    if (divisionId) next.set('divisionId', divisionId)
    if (districtId) next.set('districtId', districtId)
    if (availableOnly) next.set('availableOnly', 'true')
    if (minPrice) next.set('minPrice', minPrice)
    if (maxPrice) next.set('maxPrice', maxPrice)
    if (minRating) next.set('minRating', minRating)
    if (sort !== 'POPULARITY') next.set('sort', sort)
    setParams(next, { replace: true })
  }, [debouncedQuery, category, subcategory, divisionId, districtId, availableOnly, minPrice, maxPrice, minRating, sort, setParams])

  const effectiveLocationId = districtId || divisionId || ''
  useEffect(() => {
    let live = true
    setLoading(true)
    setError('')
    cachedGet<Page<CatalogItem>>('/services/catalog', {
      ...(debouncedQuery ? { q: debouncedQuery } : {}),
      ...(category ? { category } : {}),
      ...(subcategory ? { subcategory } : {}),
      ...(effectiveLocationId ? { locationId: effectiveLocationId } : {}),
      availableOnly,
      ...(minPrice ? { minPrice: Number(minPrice) } : {}),
      ...(maxPrice ? { maxPrice: Number(maxPrice) } : {}),
      ...(minRating ? { minRating: Number(minRating) } : {}),
      sort,
      page,
      size: 12,
    }, 60_000)
      .then(({ data }) => {
        if (!live) return
        setItems(data.content)
        setTotalElements(data.totalElements)
        setTotalPages(data.totalPages)
      })
      .catch(() => {
        if (!live) return
        setItems([])
        setError(bn ? 'এই মুহূর্তে সেবা লোড করা যায়নি।' : 'Could not load services right now.')
      })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [debouncedQuery, category, subcategory, effectiveLocationId, availableOnly, minPrice, maxPrice, minRating, sort, page])

  const areaName = districts.find((d) => d.id === districtId)?.name || divisions.find((d) => d.id === divisionId)?.name || ''
  const coverageState = items[0]?.coverageStatus || 'UNSPECIFIED'
  const hasFilters = Boolean(debouncedQuery || category || subcategory || availableOnly || minPrice || maxPrice || minRating)

  function clearFilters() {
    setQuery(''); setDebouncedQuery(''); setCategory(''); setSubcategory('')
    setAvailableOnly(false); setMinPrice(''); setMaxPrice(''); setMinRating('')
    setSort('POPULARITY'); setPage(0)
  }

  function availBadge(item: CatalogItem) {
    if (item.coverageStatus === 'ACTIVE') return { text: bn ? `চালু · ${item.availableProviders} জন` : `Available · ${item.availableProviders}`, cls: 'is-active' }
    if (item.coverageStatus === 'COMING_SOON') return { text: bn ? 'শীঘ্রই আসছে' : 'Coming soon', cls: 'is-soon' }
    if (item.coverageStatus === 'NOT_AVAILABLE') return { text: bn ? 'এখানে চালু নেই' : 'Unavailable here', cls: 'is-off' }
    return { text: bn ? 'এলাকা বেছে নিন' : 'Pick location', cls: '' }
  }

  return (
    <div className={`bb-site${bn ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        divisionId={divisionId}
        onChangeDivision={(id) => { setDivisionId(id); setDistrictId(''); setPage(0) }}
        onOpenAuth={(mode) => setAuthMode(mode)}
        announcements={meta?.announcements || []}
      />

      <main className="bb-container sl-main">
        <div className="sl-head">
          <div>
            <h1>{bn ? 'সব সেবা' : 'All Services'}</h1>
            <p>{bn ? 'মূল্য, রেটিং ও এলাকা অনুযায়ী সেবা খুঁজুন।' : 'Compare pricing, ratings, and live availability in your area.'}</p>
          </div>
          <span className="sl-count">{loading ? '…' : `${totalElements} ${bn ? 'টি সেবা' : totalElements === 1 ? 'service' : 'services'}`}</span>
        </div>

        <div className="sl-toolbar">
          <label className="sl-search">
            <Search size={17} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={bn ? 'সেবার নাম লিখুন…' : 'Search by service name…'}
              aria-label="Search services"
            />
            {query && (
              <button type="button" className="bb-link-btn" aria-label="Clear search" onClick={() => setQuery('')}>
                <X size={15} />
              </button>
            )}
          </label>

          <label className="sl-sort">
            <span>{bn ? 'সাজান' : 'Sort'}</span>
            <select value={sort} onChange={(e) => { setSort(e.target.value as CatalogSort); setPage(0) }} aria-label="Sort services">
              <option value="POPULARITY">{bn ? 'জনপ্রিয়তা' : 'Popularity'}</option>
              <option value="PRICE_ASC">{bn ? 'মূল্য: কম → বেশি' : 'Price: Low to high'}</option>
              <option value="PRICE_DESC">{bn ? 'মূল্য: বেশি → কম' : 'Price: High to low'}</option>
              <option value="RATING">{bn ? 'রেটিং' : 'Rating'}</option>
              <option value="AVAILABILITY">{bn ? 'প্রাপ্যতা' : 'Availability'}</option>
            </select>
            <ChevronDown size={14} />
          </label>

          <button type="button" className="bb-btn bb-btn-outline bb-btn-sm sl-filter-btn" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal size={15} /> {bn ? 'ফিল্টার' : 'Filters'}
          </button>
        </div>

        {!effectiveLocationId ? (
          <div className="sl-status-bar is-neutral">
            <MapPin size={15} />
            <span>{bn ? 'বুকিং প্রাপ্যতা দেখতে একটি বিভাগ বেছে নিন।' : 'Select a division to see which services are bookable in your area.'}</span>
          </div>
        ) : coverageState === 'ACTIVE' ? (
          <div className="sl-status-bar is-active">
            <BadgeCheck size={15} />
            <span>{bn ? `${areaName} এলাকায় সেবা চালু আছে।` : `Active coverage in ${areaName}.`}</span>
          </div>
        ) : coverageState === 'COMING_SOON' ? (
          <div className="sl-status-bar is-soon">
            <Clock3 size={15} />
            <span>{bn ? `${areaName} এলাকায় শীঘ্রই চালু হবে।` : `${areaName} is coming soon.`}</span>
          </div>
        ) : coverageState === 'NOT_AVAILABLE' ? (
          <div className="sl-status-bar is-off">
            <MapPin size={15} />
            <span>{bn ? `${areaName} এলাকায় এখনো সেবা চালু হয়নি।` : `Not yet active in ${areaName}.`}</span>
          </div>
        ) : null}

        <div className="sl-layout">
          {filtersOpen && <button type="button" className="sl-scrim" aria-label="Close filters" onClick={() => setFiltersOpen(false)} />}
          <aside className={`sl-filters${filtersOpen ? ' is-open' : ''}`} aria-label="Filters">
            <div className="sl-filters-head">
              <span>{bn ? 'ফিল্টার' : 'Filters'}</span>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                {hasFilters && <button type="button" className="sl-clear-btn" onClick={clearFilters}>{bn ? 'সব মুছুন' : 'Reset'}</button>}
                <button type="button" className="bb-icon-btn sl-filters-close" aria-label="Close filters" onClick={() => setFiltersOpen(false)}>
                  <X size={16} />
                </button>
              </div>
            </div>

            <fieldset className="sl-group">
              <legend>{bn ? 'এলাকা' : 'Location'}</legend>
              <select value={divisionId} onChange={(e) => { setDivisionId(e.target.value); setDistrictId(''); setPage(0) }}>
                <option value="">{bn ? 'বিভাগ বেছে নিন' : 'Choose division'}</option>
                {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              {districts.length > 0 && (
                <select value={districtId} onChange={(e) => { setDistrictId(e.target.value); setPage(0) }}>
                  <option value="">{bn ? 'যেকোনো জেলা' : 'Any district'}</option>
                  {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              )}
              <label className="sl-check">
                <input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setPage(0) }} />
                <span>{bn ? 'শুধু বুকযোগ্য সেবা' : 'Bookable only'}</span>
              </label>
            </fieldset>

            <fieldset className="sl-group">
              <legend>{bn ? 'ক্যাটাগরি' : 'Category'}</legend>
              <select value={category} onChange={(e) => { setCategory(e.target.value); setSubcategory(''); setPage(0) }}>
                <option value="">{bn ? 'সব ক্যাটাগরি' : 'All categories'}</option>
                {parentCategories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            </fieldset>

            {subcategories.length > 0 && (
              <fieldset className="sl-group">
                <legend>{bn ? 'সাব-ক্যাটাগরি' : 'Subcategory'}</legend>
                <select value={subcategory} onChange={(e) => { setSubcategory(e.target.value); setPage(0) }}>
                  <option value="">{bn ? 'সব সাব-ক্যাটাগরি' : 'All subcategories'}</option>
                  {subcategories.map((sub) => <option key={sub.id} value={sub.slug}>{sub.name}</option>)}
                </select>
              </fieldset>
            )}

            <fieldset className="sl-group">
              <legend>{bn ? 'মূল্যের সীমা (৳)' : 'Price range (৳)'}</legend>
              <div className="sl-price-pair">
                <input type="number" min={0} value={minPrice} onChange={(e) => { setMinPrice(e.target.value); setPage(0) }} placeholder="Min" />
                <span>–</span>
                <input type="number" min={0} value={maxPrice} onChange={(e) => { setMaxPrice(e.target.value); setPage(0) }} placeholder="Max" />
              </div>
            </fieldset>

            <fieldset className="sl-group">
              <legend>{bn ? 'ন্যূনতম রেটিং' : 'Rating'}</legend>
              <div className="sl-chips">
                {[{ v: '', l: bn ? 'সব' : 'Any' }, { v: '4.5', l: '4.5+' }, { v: '4', l: '4.0+' }, { v: '3', l: '3.0+' }].map((opt) => (
                  <button
                    key={opt.v || 'any'}
                    type="button"
                    className={`sl-chip${minRating === opt.v ? ' is-selected' : ''}`}
                    onClick={() => { setMinRating(opt.v); setPage(0) }}
                  >
                    {opt.v && <Star size={12} fill="currentColor" style={{ color: '#c4870b' }} />}
                    {opt.l}
                  </button>
                ))}
              </div>
            </fieldset>
          </aside>

          <section aria-live="polite">
            {error && <p className="bb-inline-notice">{error}</p>}
            {loading ? (
              <div className="sl-grid">
                {Array.from({ length: 6 }, (_, i) => <div key={i} className="sl-skeleton" />)}
              </div>
            ) : items.length > 0 ? (
              <>
                <div className="sl-grid">
                  {items.map((item) => {
                    const Icon = resolveCategoryIcon(item.categorySlug, item.iconKey)
                    const avail = availBadge(item)
                    const priceText =
                      item.pricingMethod === 'QUOTATION_REQUIRED'
                        ? (bn ? 'কোটেশন প্রয়োজন' : 'Quotation required')
                        : item.pricingMethod === 'INSPECTION_REQUIRED'
                          ? (bn ? 'পরিদর্শন প্রয়োজন' : 'Inspection required')
                          : item.startingPrice == null
                            ? (bn ? 'কোটেশন প্রয়োজন' : 'Quote on request')
                            : item.pricingMethod === 'FIXED_PRICE'
                              ? `৳${formatMoney(item.startingPrice, lang)}`
                              : `${bn ? '৳' + formatMoney(item.startingPrice, lang) + ' থেকে' : 'From ৳' + formatMoney(item.startingPrice, lang)}`

                    return (
                      <article key={item.id} className="sl-card">
                        <div className="sl-media">
                          {item.imageUrl?.startsWith('https://') ? (
                            <img src={cloudinaryUrl(item.imageUrl, { width: 480, height: 320, crop: 'fill' })} alt={item.name} loading="lazy" decoding="async" />
                          ) : (
                            <span className="sl-icon-tile">
                              <Icon size={26} strokeWidth={1.6} />
                            </span>
                          )}
                          <span className={`sl-avail ${avail.cls}`}>{avail.text}</span>
                        </div>

                        <div className="sl-body">
                          <div className="sl-meta-row">
                            <span>{item.categoryName}</span>
                            {item.averageRating != null && (
                              <span className="sl-rating">
                                <Star size={12} className="bb-star-icon" />
                                {`${item.averageRating.toFixed(1)} (${item.reviewCount})`}
                              </span>
                            )}
                          </div>
                          <h2>{item.name}</h2>
                          <p>{item.description}</p>
                          <div className="sl-specs">
                            {item.estimatedMinutes && <span><Clock3 size={12} />{item.estimatedMinutes} min</span>}
                            {item.warrantyEligible && (
                              <span style={{ color: 'var(--bb-teal-dark)', fontWeight: 600 }}>
                                <BadgeCheck size={12} />
                                {item.warrantyDurationDays ? `${item.warrantyDurationDays}d warranty` : 'Warranty'}
                              </span>
                            )}
                          </div>
                        </div>

                        <footer className="sl-foot">
                          <div className="sl-price">
                            <strong>{priceText}</strong>
                            {item.pricingMethod === 'FIXED_PRICE' && item.startingPrice != null && (
                              <small>{bn ? 'নির্ধারিত মূল্য' : 'Fixed price'}</small>
                            )}
                          </div>
                          <Link
                            className="bb-btn bb-btn-outline bb-btn-sm"
                            to={`/services/${item.id}${effectiveLocationId ? `?locationId=${encodeURIComponent(effectiveLocationId)}` : ''}`}
                          >
                            {bn ? 'বিস্তারিত' : 'View Details'}
                          </Link>
                        </footer>
                      </article>
                    )
                  })}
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
                <Search size={20} />
                <b>{bn ? 'কোনো সেবা পাওয়া যায়নি' : 'No matching services found'}</b>
                <p>{bn ? 'অন্য ফিল্টার বা কীওয়ার্ড দিয়ে চেষ্টা করুন।' : 'Try adjusting your search or clearing filters.'}</p>
                {hasFilters && <button type="button" className="bb-btn bb-btn-outline bb-btn-sm" onClick={clearFilters}>{bn ? 'সব মুছুন' : 'Reset filters'}</button>}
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
