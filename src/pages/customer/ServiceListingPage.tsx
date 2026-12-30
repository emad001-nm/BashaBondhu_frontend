import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Clock3,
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
import bannerHouseImg from '../../assets/promo-house.webp'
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

const PRICE_SLIDER_MAX = 14_000
const PRICE_SLIDER_STEP = 100

const RATING_PRESETS = [
  { value: '5', labelEn: '5★ & above', labelBn: '৫★ ও উপরে' },
  { value: '4', labelEn: '4★ & above', labelBn: '৪★ ও উপরে' },
  { value: '3', labelEn: '3★ & above', labelBn: '৩★ ও উপরে' },
]

function formatDuration(minutes: number | null, bn: boolean) {
  if (!minutes) return null
  if (minutes < 60) return bn ? `${minutes} মিনিট` : `${minutes} min`
  const hrs = minutes / 60
  if (Number.isInteger(hrs)) return bn ? `${hrs} ঘণ্টা` : `${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`
  const whole = Math.floor(hrs)
  return bn ? `${whole}–${whole + 1} ঘণ্টা` : `${whole}–${whole + 1} hrs`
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
  const [debouncedQuery, setDebouncedQuery] = useState(() => query.trim())
  const [category, setCategory] = useState(() => params.get('category') || '')
  const [subcategory, setSubcategory] = useState(() => params.get('subcategory') || '')
  const [divisionId, setDivisionId] = useState(() => params.get('divisionId') || localStorage.getItem('bb_division_id') || '')
  const [districtId, setDistrictId] = useState(() => params.has('districtId') ? params.get('districtId') || '' : localStorage.getItem('bb_district_id') || '')
  const [upazilaId, setUpazilaId] = useState(() => params.get('upazilaId') || '')
  const [unionWardId, setUnionWardId] = useState(() => params.get('unionWardId') || '')
  const [areaId, setAreaId] = useState(() => params.get('areaId') || '')
  // Show the full catalog by default, including services outside current
  // coverage. Customers can opt into filtering to bookable services.
  const [availableOnly, setAvailableOnly] = useState(() => params.get('availableOnly') === 'true')
  const [minPrice, setMinPrice] = useState(() => params.get('minPrice') || '')
  const [maxPrice, setMaxPrice] = useState(() => params.get('maxPrice') || '')
  const [priceDraftMin, setPriceDraftMin] = useState(() => Number(params.get('minPrice') || 0))
  const [priceDraftMax, setPriceDraftMax] = useState(() => Number(params.get('maxPrice') || PRICE_SLIDER_MAX))
  const priceDraftInitialized = useRef(false)
  const [minRating, setMinRating] = useState(() => params.get('minRating') || '')
  const [sort, setSort] = useState<CatalogSort>(() => (params.get('sort') as CatalogSort) || 'POPULARITY')
  const [page, setPage] = useState(0)

  const [allCategories, setAllCategories] = useState<PublicCategory[]>(() => readCachedSync<PublicCategory[]>('/categories') || [])
  const [divisions, setDivisions] = useState<PublicLocation[]>(() => readCachedSync<PublicLocation[]>('/locations', { level: 'DIVISION' }) || [])
  // Keep every division selectable. Availability limits service results, not
  // which locations customers can browse or inspect.
  const shownDivisions = divisions
  const [allDistricts, setAllDistricts] = useState<PublicLocation[]>(() => readCachedSync<PublicLocation[]>('/locations', { level: 'DISTRICT' }) || [])
  const districts = useMemo(() => allDistricts.filter((district) => district.parentId === divisionId), [allDistricts, divisionId])
  const shownDistricts = useMemo(() => districts.filter((item) => !availableOnly || item.serviceStatus === 'ACTIVE' || item.id === districtId), [districts, availableOnly, districtId])
  const [upazilas, setUpazilas] = useState<PublicLocation[]>(() => districtId ? readCachedSync<PublicLocation[]>('/locations', { level: 'UPAZILA_THANA', parentId: districtId }) || [] : [])
  const [unions, setUnions] = useState<PublicLocation[]>(() => upazilaId ? readCachedSync<PublicLocation[]>('/locations', { level: 'UNION_WARD', parentId: upazilaId }) || [] : [])
  const [areas, setAreas] = useState<PublicLocation[]>(() => unionWardId ? readCachedSync<PublicLocation[]>('/locations', { level: 'AREA_LOCALITY', parentId: unionWardId }) || [] : [])
  const shownUpazilas = useMemo(() => upazilas.filter((item) => !availableOnly || item.serviceStatus === 'ACTIVE' || item.id === upazilaId), [upazilas, availableOnly, upazilaId])
  const shownUnions = useMemo(() => unions.filter((item) => !availableOnly || item.serviceStatus === 'ACTIVE' || item.id === unionWardId), [unions, availableOnly, unionWardId])
  const shownAreas = useMemo(() => areas.filter((item) => !availableOnly || item.serviceStatus === 'ACTIVE' || item.id === areaId), [areas, availableOnly, areaId])
  const [meta, setMeta] = useState<HomepageMeta | null>(() => readCachedSync<HomepageMeta>('/public/homepage-meta'))

  // Header catalogue links can change only the query string while this page
  // remains mounted. Rehydrate every filter from the URL so mouse clicks on a
  // category or subcategory actually update the listing.
  useEffect(() => {
    const nextQuery = params.get('q') || ''
    const nextCategory = params.get('category') || ''
    const nextSubcategory = params.get('subcategory') || ''
    const nextDivisionId = params.has('divisionId') ? params.get('divisionId') || '' : localStorage.getItem('bb_division_id') || ''
    const nextDistrictId = params.has('districtId') ? params.get('districtId') || '' : localStorage.getItem('bb_district_id') || ''
    const nextUpazilaId = params.get('upazilaId') || ''
    const nextUnionWardId = params.get('unionWardId') || ''
    const nextAreaId = params.get('areaId') || ''
    const nextAvailableOnly = params.get('availableOnly') === 'true'
    const nextMinPrice = params.get('minPrice') || ''
    const nextMaxPrice = params.get('maxPrice') || ''
    const nextMinRating = params.get('minRating') || ''
    const nextSort = (params.get('sort') as CatalogSort) || 'POPULARITY'

    setQuery(current => current === nextQuery ? current : nextQuery)
    const nextDebouncedQuery = nextQuery.trim()
    setDebouncedQuery(current => current === nextDebouncedQuery ? current : nextDebouncedQuery)
    setCategory(current => current === nextCategory ? current : nextCategory)
    setSubcategory(current => current === nextSubcategory ? current : nextSubcategory)
    setDivisionId(current => current === nextDivisionId ? current : nextDivisionId)
    setDistrictId(current => current === nextDistrictId ? current : nextDistrictId)
    setUpazilaId(current => current === nextUpazilaId ? current : nextUpazilaId)
    setUnionWardId(current => current === nextUnionWardId ? current : nextUnionWardId)
    setAreaId(current => current === nextAreaId ? current : nextAreaId)
    setAvailableOnly(current => current === nextAvailableOnly ? current : nextAvailableOnly)
    setMinPrice(current => current === nextMinPrice ? current : nextMinPrice)
    setMaxPrice(current => current === nextMaxPrice ? current : nextMaxPrice)
    setMinRating(current => current === nextMinRating ? current : nextMinRating)
    setSort(current => current === nextSort ? current : nextSort)
    setPage(0)
  }, [params])

  useEffect(() => {
    setPriceDraftMin(Math.min(PRICE_SLIDER_MAX, Math.max(0, minPrice === '' ? 0 : Number(minPrice) || 0)))
    setPriceDraftMax(Math.min(PRICE_SLIDER_MAX, Math.max(0, maxPrice === '' ? PRICE_SLIDER_MAX : Number(maxPrice) || 0)))
  }, [minPrice, maxPrice])

  useEffect(() => {
    if (!priceDraftInitialized.current) {
      priceDraftInitialized.current = true
      return
    }
    const timeout = window.setTimeout(() => {
      setMinPrice(priceDraftMin > 0 ? String(priceDraftMin) : '')
      setMaxPrice(priceDraftMax < PRICE_SLIDER_MAX ? String(priceDraftMax) : '')
      setPage(0)
    }, 350)
    return () => window.clearTimeout(timeout)
  }, [priceDraftMin, priceDraftMax])

  const initialCatalogParams = {
    ...(debouncedQuery ? { q: debouncedQuery } : {}),
    ...(category ? { category } : {}),
    ...(subcategory ? { subcategory } : {}),
    ...((areaId || unionWardId || upazilaId || districtId || divisionId) ? { locationId: areaId || unionWardId || upazilaId || districtId || divisionId } : {}),
    availableOnly,
    ...(minPrice !== '' ? { minPrice: Number(minPrice) } : {}),
    ...(maxPrice !== '' ? { maxPrice: Number(maxPrice) } : {}),
    ...(minRating ? { minRating: Number(minRating) } : {}),
    sort,
    page,
    size: 12,
  }
  const initialCatalog = readCachedSync<Page<CatalogItem>>('/services/catalog', initialCatalogParams)
  const [items, setItems] = useState<CatalogItem[]>(() => initialCatalog?.content || [])
  const [totalElements, setTotalElements] = useState(() => initialCatalog?.totalElements || 0)
  const [totalPages, setTotalPages] = useState(() => initialCatalog?.totalPages || 0)
  const [loading, setLoading] = useState(() => !initialCatalog)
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
      cachedGet<PublicLocation[]>('/locations', { level: 'DISTRICT' }, 10 * 60_000),
      cachedGet<HomepageMeta>('/public/homepage-meta', undefined, 2 * 60_000),
    ]).then(([catRes, divRes, districtRes, metaRes]) => {
      if (!live) return
      if (catRes.status === 'fulfilled') setAllCategories(catRes.value.data)
      if (divRes.status === 'fulfilled') setDivisions(divRes.value.data)
      if (districtRes.status === 'fulfilled') setAllDistricts(districtRes.value.data)
      if (metaRes.status === 'fulfilled') setMeta(metaRes.value.data)
    })
    return () => { live = false }
  }, [])

  useEffect(() => {
    let live = true
    if (!districtId) { setUpazilas([]); setUnions([]); setAreas([]); return () => { live = false } }
    cachedGet<PublicLocation[]>('/locations', { level: 'UPAZILA_THANA', parentId: districtId }, 10 * 60_000)
      .then(({ data }) => { if (live) setUpazilas(data) }).catch(() => { if (live) setUpazilas([]) })
    return () => { live = false }
  }, [districtId])

  useEffect(() => {
    let live = true
    if (!upazilaId) { setUnions([]); setAreas([]); return () => { live = false } }
    cachedGet<PublicLocation[]>('/locations', { level: 'UNION_WARD', parentId: upazilaId }, 10 * 60_000)
      .then(({ data }) => { if (live) setUnions(data) }).catch(() => { if (live) setUnions([]) })
    return () => { live = false }
  }, [upazilaId])

  useEffect(() => {
    let live = true
    if (!unionWardId) { setAreas([]); return () => { live = false } }
    cachedGet<PublicLocation[]>('/locations', { level: 'AREA_LOCALITY', parentId: unionWardId }, 10 * 60_000)
      .then(({ data }) => { if (live) setAreas(data) }).catch(() => { if (live) setAreas([]) })
    return () => { live = false }
  }, [unionWardId])

  useEffect(() => {
    if (divisionId) {
      localStorage.setItem('bb_division_id', divisionId)
      localStorage.setItem('bb_service_location', districtId || divisionId)
    } else {
      localStorage.removeItem('bb_division_id')
      localStorage.removeItem('bb_service_location')
    }
    if (districtId) localStorage.setItem('bb_district_id', districtId)
    else localStorage.removeItem('bb_district_id')
  }, [divisionId, districtId])

  useEffect(() => {
    if (districtId && allDistricts.length && !districts.some((district) => district.id === districtId)) setDistrictId('')
  }, [districtId, allDistricts, districts])

  useEffect(() => {
    if (upazilaId && upazilas.length && !upazilas.some((item) => item.id === upazilaId)) {
      setUpazilaId(''); setUnionWardId(''); setAreaId('')
    }
  }, [upazilaId, upazilas])

  useEffect(() => {
    if (unionWardId && unions.length && !unions.some((item) => item.id === unionWardId)) {
      setUnionWardId(''); setAreaId('')
    }
  }, [unionWardId, unions])

  useEffect(() => {
    if (areaId && areas.length && !areas.some((item) => item.id === areaId)) setAreaId('')
  }, [areaId, areas])

  const parentCategories = useMemo(() => allCategories.filter((c) => !c.parentId), [allCategories])
  const selectedParent = useMemo(() => parentCategories.find((c) => c.slug === category) || null, [parentCategories, category])
  const subcategories = useMemo(
    () => (selectedParent ? allCategories.filter((c) => c.parentId === selectedParent.id) : []),
    [allCategories, selectedParent],
  )

  useEffect(() => {
    if (!allCategories.length) return
    const categoryRecord = allCategories.find((item) => item.slug === category)
    if (category && !categoryRecord) {
      setCategory('')
      setSubcategory('')
      setPage(0)
      return
    }
    if (categoryRecord?.parentId) {
      const owner = parentCategories.find((item) => item.id === categoryRecord.parentId)
      if (owner) {
        setCategory(owner.slug)
        if (!subcategory) setSubcategory(categoryRecord.slug)
        return
      }
    }
    if (!subcategory) return
    const selectedSubcategory = allCategories.find((item) => item.slug === subcategory && item.parentId)
    if (!selectedSubcategory) {
      setSubcategory('')
      return
    }
    const owner = parentCategories.find((item) => item.id === selectedSubcategory.parentId)
    if (!owner) setSubcategory('')
    else if (!category) setCategory(owner.slug)
    else if (category !== owner.slug) setSubcategory('')
  }, [allCategories, parentCategories, category, subcategory])

  useEffect(() => {
    const next = new URLSearchParams()
    if (debouncedQuery) next.set('q', debouncedQuery)
    if (category) next.set('category', category)
    if (subcategory) next.set('subcategory', subcategory)
    if (divisionId) next.set('divisionId', divisionId)
    if (districtId) next.set('districtId', districtId)
    if (upazilaId) next.set('upazilaId', upazilaId)
    if (unionWardId) next.set('unionWardId', unionWardId)
    if (areaId) next.set('areaId', areaId)
    if (availableOnly) next.set('availableOnly', 'true')
    if (minPrice) next.set('minPrice', minPrice)
    if (maxPrice) next.set('maxPrice', maxPrice)
    if (minRating) next.set('minRating', minRating)
    if (sort !== 'POPULARITY') next.set('sort', sort)
    setParams(next, { replace: true })
  }, [debouncedQuery, category, subcategory, divisionId, districtId, upazilaId, unionWardId, areaId, availableOnly, minPrice, maxPrice, minRating, sort, setParams])

  const effectiveLocationId = areaId || unionWardId || upazilaId || districtId || divisionId || ''
  useEffect(() => {
    let live = true
    const reqParams = {
      ...(debouncedQuery ? { q: debouncedQuery } : {}),
      ...(category ? { category } : {}),
      ...(subcategory ? { subcategory } : {}),
      ...(effectiveLocationId ? { locationId: effectiveLocationId } : {}),
      availableOnly,
      ...(minPrice !== '' ? { minPrice: Number(minPrice) } : {}),
      ...(maxPrice !== '' ? { maxPrice: Number(maxPrice) } : {}),
      ...(minRating ? { minRating: Number(minRating) } : {}),
      sort,
      page,
      size: 12,
    }
    const cached = readCachedSync<Page<CatalogItem>>('/services/catalog', reqParams)
    if (cached) {
      setItems(cached.content)
      setTotalElements(cached.totalElements)
      setTotalPages(cached.totalPages)
      setLoading(false)
    } else {
      setLoading(true)
    }
    setError('')
    cachedGet<Page<CatalogItem>>('/services/catalog', reqParams, 60_000)
      .then(({ data }) => {
        if (!live) return
        setItems(data.content)
        setTotalElements(data.totalElements)
        setTotalPages(data.totalPages)
        // Prefetch the next catalog page & top 3 service detail views for instant Amazon/Daraz-style clicks.
        if (page + 1 < data.totalPages) {
          prefetchGet('/services/catalog', { ...reqParams, page: page + 1 }, 60_000)
        }
        data.content.slice(0, 3).forEach((svc) => {
          prefetchGet(`/services/${svc.id}/details`, effectiveLocationId ? { locationId: effectiveLocationId } : undefined, 2 * 60_000)
        })
      })
      .catch(() => {
        if (live && !cached) {
          setItems([])
          setError(bn ? 'এই মুহূর্তে সেবা লোড করা যায়নি।' : 'Could not load services right now.')
        }
      })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [debouncedQuery, category, subcategory, effectiveLocationId, availableOnly, minPrice, maxPrice, minRating, sort, page, bn])

  const areaName = areas.find((item) => item.id === areaId)?.name
    || unions.find((item) => item.id === unionWardId)?.name
    || upazilas.find((item) => item.id === upazilaId)?.name
    || districts.find((d) => d.id === districtId)?.name
    || divisions.find((d) => d.id === divisionId)?.name
    || ''
  const coverageState = items[0]?.coverageStatus || 'UNSPECIFIED'
  const hasFilters = Boolean(debouncedQuery || category || subcategory || availableOnly || minPrice !== '' || maxPrice !== '' || minRating)

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    setDebouncedQuery(query.trim())
    setPage(0)
  }

  function clearFilters() {
    localStorage.removeItem('bb_division_id')
    localStorage.removeItem('bb_district_id')
    localStorage.removeItem('bb_service_location')
    setQuery(''); setDebouncedQuery(''); setCategory(''); setSubcategory('')
    setDivisionId(''); setDistrictId(''); setUpazilaId(''); setUnionWardId(''); setAreaId('')
    setAvailableOnly(false); setMinPrice(''); setMaxPrice(''); setMinRating('')
    setSort('POPULARITY'); setPage(0)
  }

  function applyPriceRange() {
    setMinPrice(priceDraftMin > 0 ? String(priceDraftMin) : '')
    setMaxPrice(priceDraftMax < PRICE_SLIDER_MAX ? String(priceDraftMax) : '')
    setPage(0)
  }

  function toggleRatingPreset(value: string) {
    setMinRating((current) => (current === value ? '' : value))
    setPage(0)
  }

  function availBadge(item: CatalogItem) {
    if (effectiveLocationId && item.coverageStatus === 'ACTIVE' && !item.bookable) {
      return { text: bn ? 'এই এলাকায় উপলব্ধ নয়' : 'No provider available here', cls: 'is-off' }
    }
    if (item.coverageStatus === 'ACTIVE') return { text: bn ? 'উপলব্ধ' : 'Available', cls: 'is-active' }
    if (item.coverageStatus === 'COMING_SOON') return { text: bn ? 'শীঘ্রই আসছে' : 'Coming soon', cls: 'is-soon' }
    if (item.coverageStatus === 'NOT_AVAILABLE') return { text: bn ? 'চালু নেই' : 'Unavailable', cls: 'is-off' }
    return { text: bn ? 'এলাকা দেখুন' : 'Check area', cls: 'is-neutral' }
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

      <main>
        {/* 1. Deep Navy "Our Services" Hero Banner */}
        <section className="sl-hero">
          <div className="sl-hero-bg" aria-hidden="true">
            <img src={bannerHouseImg} alt="" decoding="async" />
            <div className="sl-hero-scrim" />
          </div>
          <div className="bb-container sl-hero-inner">
            <h1>{bn ? 'আমাদের সেবাসমূহ' : 'Our Services'}</h1>
            <p>{bn ? 'আপনার বাসার জন্য সঠিক সেবাটি খুঁজে নিন' : 'Find the right service for your home'}</p>
          </div>
        </section>

        {/* 2. Unified Horizontal Search Bar */}
        <section className="bb-container sl-search-wrap">
          <form className="sl-unified-search" onSubmit={handleSearchSubmit}>
            <label className="sl-u-field">
              <Search size={17} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={bn ? 'সেবা খুঁজুন…' : 'Search services...'}
                aria-label={bn ? 'সেবা খুঁজুন' : 'Search services'}
              />
              {query && (
                <button type="button" className="bb-link-btn" aria-label="Clear search" onClick={() => { setQuery(''); setDebouncedQuery(''); setPage(0) }}>
                  <X size={15} />
                </button>
              )}
            </label>

            <label className="sl-u-select">
              <select
                value={category}
                onChange={(e) => { setCategory(e.target.value); setSubcategory(''); setPage(0) }}
                aria-label={bn ? 'ক্যাটাগরি' : 'Category'}
              >
                <option value="">{bn ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
                {parentCategories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
              <ChevronDown size={14} />
            </label>

            <label className="sl-u-select sl-u-loc">
              <MapPin size={15} />
              <select
                value={divisionId}
                onChange={(e) => { setDivisionId(e.target.value); setDistrictId(''); setUpazilaId(''); setUnionWardId(''); setAreaId(''); setPage(0) }}
                aria-label={bn ? 'বিভাগ' : 'Location'}
              >
                <option value="">{bn ? 'সব বিভাগ' : 'All Locations'}</option>
                {shownDivisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <ChevronDown size={14} />
            </label>

            <button type="submit" className="sl-u-btn">
              {bn ? 'খুঁজুন' : 'Search'}
            </button>

            <button
              type="button"
              className="bb-btn bb-btn-outline sl-filter-btn"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal size={15} /> {bn ? 'ফিল্টার' : 'Filters'}
            </button>
          </form>
        </section>

        {/* 3. Main Catalog Layout: Sidebar "Filter By" + Results Grid */}
        <section className="bb-container sl-main">
          <div className="sl-layout">
            {filtersOpen && <button type="button" className="sl-scrim" aria-label="Close filters" onClick={() => setFiltersOpen(false)} />}
            <aside className={`sl-filters${filtersOpen ? ' is-open' : ''}`} aria-label={bn ? 'ফিল্টার' : 'Filter By'}>
              <div className="sl-filters-head">
                <h2>{bn ? 'ফিল্টার করুন' : 'Filter By'}</h2>
                <button type="button" className="bb-icon-btn sl-filters-close" aria-label="Close filters" onClick={() => setFiltersOpen(false)}>
                  <X size={16} />
                </button>
              </div>

              <fieldset className="sl-group">
                <legend>{bn ? 'ক্যাটাগরি' : 'Category'}</legend>
                <label className="sl-select-wrap">
                  <select value={category} onChange={(e) => { setCategory(e.target.value); setSubcategory(''); setPage(0) }}>
                    <option value="">{bn ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
                    {parentCategories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </fieldset>

              <fieldset className="sl-group">
                <legend>{bn ? 'সাব-ক্যাটাগরি' : 'Subcategory'}</legend>
                <label className="sl-select-wrap">
                  <select
                    value={subcategory}
                    disabled={subcategories.length === 0}
                    onChange={(e) => { setSubcategory(e.target.value); setPage(0) }}
                  >
                    <option value="">{bn ? 'সব' : 'All'}</option>
                    {subcategories.map((sub) => <option key={sub.id} value={sub.slug}>{sub.name}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </fieldset>

              <fieldset className="sl-group">
                <legend>{bn ? 'এলাকা' : 'Location'}</legend>
                <label className="sl-select-wrap">
                  <select value={divisionId} onChange={(e) => { setDivisionId(e.target.value); setDistrictId(''); setUpazilaId(''); setUnionWardId(''); setAreaId(''); setPage(0) }}>
                    <option value="">{bn ? 'সব বিভাগ' : 'All Divisions'}</option>
                    {shownDivisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
                {divisionId && (
                  <label className="sl-select-wrap">
                    <select value={districtId} onChange={(e) => { setDistrictId(e.target.value); setUpazilaId(''); setUnionWardId(''); setAreaId(''); setPage(0) }}>
                      <option value="">{bn ? 'যেকোনো জেলা' : 'Any district'}</option>
                      {shownDistricts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                    <ChevronDown size={14} />
                  </label>
                )}
                <label className="sl-select-wrap">
                  <select value={upazilaId} disabled={!districtId || !upazilas.length} onChange={(e) => { setUpazilaId(e.target.value); setUnionWardId(''); setAreaId(''); setPage(0) }}>
                    <option value="">{bn ? 'সব উপজেলা / থানা' : 'All Upazilas / Thanas'}</option>
                    {shownUpazilas.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
                <label className="sl-select-wrap">
                  <select value={unionWardId} disabled={!upazilaId || !unions.length} onChange={(e) => { setUnionWardId(e.target.value); setAreaId(''); setPage(0) }}>
                    <option value="">{bn ? 'সব ইউনিয়ন / ওয়ার্ড' : 'All Unions / Wards'}</option>
                    {shownUnions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
                <label className="sl-select-wrap">
                  <select value={areaId} disabled={!unionWardId || !areas.length} onChange={(e) => { setAreaId(e.target.value); setPage(0) }}>
                    <option value="">{bn ? 'সব এলাকা' : 'All Areas'}</option>
                    {shownAreas.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                  <ChevronDown size={14} />
                </label>
                <label className="sl-check">
                  <input type="checkbox" checked={availableOnly} onChange={(e) => { setAvailableOnly(e.target.checked); setPage(0) }} />
                  <span>{bn ? 'শুধু বুকযোগ্য সেবা' : 'Available only'}</span>
                </label>
              </fieldset>

              <fieldset className="sl-group">
                <legend>{bn ? 'মূল্যের সীমা' : 'Price Range'}</legend>
                <div className="sl-price-range" aria-label={bn ? 'মূল্যের সীমা বাছাই করুন' : 'Choose a price range'}>
                  <div className="sl-price-range-values" aria-live="polite">
                    <span>৳{formatMoney(priceDraftMin, lang)}</span>
                    <span>৳{formatMoney(priceDraftMax, lang)}</span>
                  </div>
                  <div className="sl-range-control" onPointerUp={applyPriceRange} onPointerDown={event => {
                    const target = event.target
                    if (!(target instanceof HTMLElement) || !target.closest('.sl-range-track')) return
                    const bounds = event.currentTarget.getBoundingClientRect()
                    const ratio = Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width))
                    const value = Math.round((ratio * PRICE_SLIDER_MAX) / PRICE_SLIDER_STEP) * PRICE_SLIDER_STEP
                    if (Math.abs(value - priceDraftMin) <= Math.abs(value - priceDraftMax)) {
                      setPriceDraftMin(Math.min(value, priceDraftMax - PRICE_SLIDER_STEP))
                    } else {
                      setPriceDraftMax(Math.max(value, priceDraftMin + PRICE_SLIDER_STEP))
                    }
                  }}>
                    <div className="sl-range-track"><span style={{ left: `${(priceDraftMin / PRICE_SLIDER_MAX) * 100}%`, right: `${100 - (priceDraftMax / PRICE_SLIDER_MAX) * 100}%` }}/></div>
                    <input
                      aria-label={bn ? 'সর্বনিম্ন মূল্য' : 'Minimum price'}
                      type="range"
                      min="0"
                      max={PRICE_SLIDER_MAX}
                      step={PRICE_SLIDER_STEP}
                      value={priceDraftMin}
                      onChange={event => setPriceDraftMin(Math.min(Number(event.target.value), priceDraftMax - PRICE_SLIDER_STEP))}
                      onPointerUp={applyPriceRange}
                      onKeyUp={applyPriceRange}
                      onBlur={applyPriceRange}
                    />
                    <input
                      aria-label={bn ? 'সর্বোচ্চ মূল্য' : 'Maximum price'}
                      type="range"
                      min="0"
                      max={PRICE_SLIDER_MAX}
                      step={PRICE_SLIDER_STEP}
                      value={priceDraftMax}
                      onChange={event => setPriceDraftMax(Math.max(Number(event.target.value), priceDraftMin + PRICE_SLIDER_STEP))}
                      onPointerUp={applyPriceRange}
                      onKeyUp={applyPriceRange}
                      onBlur={applyPriceRange}
                    />
                  </div>
                </div>
              </fieldset>

              <fieldset className="sl-group">
                <legend>{bn ? 'রেটিং' : 'Rating'}</legend>
                <div className="sl-check-list">
                  {RATING_PRESETS.map((preset) => {
                    const checked = minRating === preset.value
                    return (
                      <label key={preset.value} className="sl-check">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRatingPreset(preset.value)}
                        />
                        <span className="sl-rating-opt">
                          <b>{bn ? preset.labelBn.split(' ')[0] : preset.value}</b>
                          <Star size={13} className="bb-star-icon" />
                          {bn ? 'ও উপরে' : '& above'}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <button
                type="button"
                className="sl-reset-btn"
                onClick={clearFilters}
                disabled={!hasFilters && sort === 'POPULARITY'}
              >
                {bn ? 'ফিল্টার রিসেট করুন' : 'Reset Filters'}
              </button>
            </aside>

            <section className="sl-results" aria-live="polite">
              <div className="sl-results-top">
                <div className="sl-results-meta">
                  <span className="sl-count">
                    {loading ? '…' : `${totalElements} ${bn ? 'টি সেবা' : totalElements === 1 ? 'service' : 'services'}`}
                  </span>
                  {effectiveLocationId && coverageState !== 'UNSPECIFIED' && (
                    <span className={`sl-cov-pill is-${coverageState === 'ACTIVE' ? 'active' : coverageState === 'COMING_SOON' ? 'soon' : 'off'}`}>
                      {coverageState === 'ACTIVE' ? <BadgeCheck size={13} /> : coverageState === 'COMING_SOON' ? <Clock3 size={13} /> : <MapPin size={13} />}
                      {coverageState === 'ACTIVE'
                        ? (bn ? `${areaName} চালু` : `Active in ${areaName}`)
                        : coverageState === 'COMING_SOON'
                          ? (bn ? `${areaName} শীঘ্রই আসছে` : `${areaName} coming soon`)
                          : (bn ? `${areaName} চালু নেই` : `Not active in ${areaName}`)}
                    </span>
                  )}
                </div>

                <label className="sl-sort">
                  <span>{bn ? 'সাজান:' : 'Sort by:'}</span>
                  <div className="sl-sort-box">
                    <select value={sort} onChange={(e) => { setSort(e.target.value as CatalogSort); setPage(0) }} aria-label="Sort services">
                      <option value="POPULARITY">{bn ? 'জনপ্রিয়তা' : 'Popularity'}</option>
                      <option value="PRICE_ASC">{bn ? 'মূল্য: কম → বেশি' : 'Price: Low to High'}</option>
                      <option value="PRICE_DESC">{bn ? 'মূল্য: বেশি → কম' : 'Price: High to Low'}</option>
                      <option value="RATING">{bn ? 'সর্বোচ্চ রেটিং' : 'Top Rated'}</option>
                      <option value="AVAILABILITY">{bn ? 'প্রাপ্যতা' : 'Availability'}</option>
                    </select>
                    <ChevronDown size={14} />
                  </div>
                </label>
              </div>

              {error && <p className="bb-inline-notice">{error}</p>}

              {loading ? (
                <div className="sl-grid">
                  {Array.from({ length: 4 }, (_, i) => <div key={i} className="sl-skeleton" />)}
                </div>
              ) : items.length > 0 ? (
                <>
                  <div className="sl-grid">
                    {items.map((item) => {
                      const avail = availBadge(item)
                      const durationLabel = formatDuration(item.estimatedMinutes, bn)
                      const ServiceIcon = resolveCategoryIcon(item.categorySlug, item.iconKey)
                      const priceText =
                        item.pricingMethod === 'QUOTATION_REQUIRED'
                          ? (bn ? 'কোটেশন প্রয়োজন' : 'Quote required')
                          : item.pricingMethod === 'INSPECTION_REQUIRED'
                            ? (bn ? 'পরিদর্শন প্রয়োজন' : 'Inspection')
                            : item.startingPrice == null
                              ? (bn ? 'কোটেশন' : 'Quote')
                              : item.pricingMethod === 'FIXED_PRICE'
                                ? `৳${formatMoney(item.startingPrice, lang)}`
                                : `৳${formatMoney(item.startingPrice, lang)}+`

                      return (
                        <article key={item.id} className={`sl-card${item.imageUrl?.startsWith('https://') ? ' has-image' : ''}`}>
                          <Link
                            to={`/services/${item.id}${effectiveLocationId ? `?locationId=${encodeURIComponent(effectiveLocationId)}` : ''}`}
                            className="sl-media"
                            aria-label={item.name}
                            onMouseEnter={() => prefetchGet(`/services/${item.id}/details`, effectiveLocationId ? { locationId: effectiveLocationId } : undefined, 120_000)}
                            onFocus={() => prefetchGet(`/services/${item.id}/details`, effectiveLocationId ? { locationId: effectiveLocationId } : undefined, 120_000)}
                            onTouchStart={() => prefetchGet(`/services/${item.id}/details`, effectiveLocationId ? { locationId: effectiveLocationId } : undefined, 120_000)}
                          >
                            {item.imageUrl?.startsWith('https://') ? (
                              <img src={cloudinaryUrl(item.imageUrl, { width: 640, height: 380, crop: 'fill' })} alt={item.name} loading="lazy" decoding="async" />
                            ) : (
                              <span className="sl-icon-tile">
                                <ServiceIcon size={28} strokeWidth={1.7} />
                                <small>{item.categoryName}</small>
                              </span>
                            )}
                          </Link>

                          <div className="sl-body">
                            <h2>{item.name}</h2>
                            <p>{item.description}</p>

                            <div className="sl-info-grid">
                              <strong className="sl-card-price">{priceText}</strong>
                              <span className="sl-rating">
                                {item.averageRating != null ? (
                                  <>
                                    <Star size={14} className="bb-star-icon" />
                                    <b>{item.averageRating.toFixed(1)}</b>
                                    <small>({item.reviewCount})</small>
                                  </>
                                ) : null}
                              </span>

                              <span className="sl-card-duration">
                                {durationLabel ? (
                                  <>
                                    <Clock3 size={14} />
                                    {durationLabel}
                                  </>
                                ) : item.warrantyEligible ? (
                                  <>
                                    <BadgeCheck size={14} />
                                    {item.warrantyDurationDays ? `${item.warrantyDurationDays}d warranty` : 'Warranty'}
                                  </>
                                ) : (
                                  bn ? 'সময় পরিবর্তনশীল' : 'Time varies'
                                )}
                              </span>

                              <span className={`sl-avail-pill ${avail.cls}`}>
                                <CheckCircle2 size={12} />
                                {avail.text}
                              </span>
                            </div>

                            <Link
                              className="sl-view-btn"
                              to={`/services/${item.id}${effectiveLocationId ? `?locationId=${encodeURIComponent(effectiveLocationId)}` : ''}`}
                              onMouseEnter={() => prefetchGet(`/services/${item.id}/details`, effectiveLocationId ? { locationId: effectiveLocationId } : undefined, 120_000)}
                              onFocus={() => prefetchGet(`/services/${item.id}/details`, effectiveLocationId ? { locationId: effectiveLocationId } : undefined, 120_000)}
                              onTouchStart={() => prefetchGet(`/services/${item.id}/details`, effectiveLocationId ? { locationId: effectiveLocationId } : undefined, 120_000)}
                            >
                              {bn ? 'বিস্তারিত দেখুন' : 'View Details'}
                            </Link>
                          </div>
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
                  {hasFilters && <button type="button" className="bb-btn bb-btn-outline bb-btn-sm" onClick={clearFilters}>{bn ? 'সব মুছুন' : 'Reset Filters'}</button>}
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
