import { Fragment, useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  FileText,
  MapPin,
  Search,
  Star,
  ThumbsUp,
  UsersRound,
} from 'lucide-react'
import { cachedGet, prefetchGet, readCachedSync, type Page, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import BangladeshCoverageMap from './BangladeshCoverageMap'
import promoHouseImg from '../../assets/promo-house.webp'
import {
  cloudinaryUrl,
  formatDate,
  formatExperience,
  formatMoney,
  initialsOf,
  resolveCategoryIcon,
  resolveCategoryTone,
  type CoverageDivision,
  type HomepageMeta,
  type PublicCategory,
  type PublicProvider,
  type PublicService,
} from './homepageData'
import { COPY, type SiteLanguage } from './homepageI18n'
import './customer-landing.css'

interface PopularCatalogItem extends PublicService {
  imageUrl?: string | null
  categoryName?: string | null
}

const HOW_STEP_ICONS = [Search, FileText, MapPin, UsersRound, BadgeCheck, ThumbsUp, Star]
const HOW_STEP_TONES = [
  { bg: '#e8f4f3', fg: '#0b7a70' },
  { bg: '#eaf1f8', fg: '#1d5685' },
  { bg: '#e6f5f2', fg: '#086058' },
  { bg: '#eef2f7', fg: '#10243a' },
  { bg: '#e7f6f4', fg: '#0b7a70' },
  { bg: '#eaf1f8', fg: '#1b4e78' },
  { bg: '#fdf5e4', fg: '#b57b0e' },
]

export default function CustomerLandingPage() {
  const navigate = useNavigate()
  const [lang, setLang] = useState<SiteLanguage>(() => (localStorage.getItem('bb_lang') === 'bn' ? 'bn' : 'en'))
  const t = COPY[lang]

  useEffect(() => {
    localStorage.setItem('bb_lang', lang)
    document.documentElement.lang = lang
  }, [lang])

  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(() => {
    const requested = new URLSearchParams(window.location.search).get('auth')
    return requested === 'register' ? 'register' : requested === 'login' ? 'login' : null
  })

  const [categories, setCategories] = useState<PublicCategory[]>(() => {
    const cached = readCachedSync<PublicCategory[]>('/categories')
    return cached ? cached.filter((c) => !c.parentId) : []
  })
  const [categoriesLoading, setCategoriesLoading] = useState(() => !readCachedSync<PublicCategory[]>('/categories'))
  const [categoryError, setCategoryError] = useState(false)
  const [popularServices, setPopularServices] = useState<PopularCatalogItem[]>(() => {
    const cached = readCachedSync<Page<PopularCatalogItem>>('/services/catalog', { size: 8, sort: 'POPULARITY' })
    return cached?.content || []
  })
  const [popularLoading, setPopularLoading] = useState(
    () => !readCachedSync<Page<PopularCatalogItem>>('/services/catalog', { size: 8, sort: 'POPULARITY' }),
  )
  const [divisions, setDivisions] = useState<PublicLocation[]>(() => readCachedSync<PublicLocation[]>('/locations', { level: 'DIVISION' }) || [])
  const [allDistricts, setAllDistricts] = useState<PublicLocation[]>(() => readCachedSync<PublicLocation[]>('/locations', { level: 'DISTRICT' }) || [])
  const [divisionId, setDivisionId] = useState(() => localStorage.getItem('bb_division_id') || '')
  const [districtId, setDistrictId] = useState(() => localStorage.getItem('bb_district_id') || '')
  const [query, setQuery] = useState('')
  const [meta, setMeta] = useState<HomepageMeta | null>(() => readCachedSync<HomepageMeta>('/public/homepage-meta'))
  const [providers, setProviders] = useState<PublicProvider[]>(() => {
    const initialLocation = localStorage.getItem('bb_district_id') || localStorage.getItem('bb_division_id') || ''
    return readCachedSync<PublicProvider[]>('/providers/featured', { limit: 6, ...(initialLocation ? { locationId: initialLocation } : {}) }) || []
  })
  const [selectedCoverageId, setSelectedCoverageId] = useState('')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const districts = allDistricts.filter((district) => district.parentId === divisionId && district.serviceStatus === 'ACTIVE')

  useEffect(() => {
    let live = true
    cachedGet<PublicCategory[]>('/categories', undefined, 5 * 60_000)
      .then(({ data }) => { if (live) { setCategories(data.filter((category) => !category.parentId)); setCategoryError(false) } })
      .catch(() => { if (live) setCategoryError(true) })
      .finally(() => { if (live) setCategoriesLoading(false) })

    cachedGet<PublicLocation[]>('/locations', { level: 'DIVISION' }, 10 * 60_000)
      .then(({ data }) => {
        if (!live) return
        setDivisions(data)
        setDivisionId((current) => {
          if (current && data.some((division) => division.id === current && division.serviceStatus === 'ACTIVE')) return current
          return data.find((division) => division.serviceStatus === 'ACTIVE')?.id || data[0]?.id || ''
        })
      })
      .catch(() => {})

    cachedGet<PublicLocation[]>('/locations', { level: 'DISTRICT' }, 10 * 60_000)
      .then(({ data }) => { if (live) setAllDistricts(data) })
      .catch(() => {})

    cachedGet<Page<PopularCatalogItem>>('/services/catalog', { size: 8, sort: 'POPULARITY' }, 60_000)
      .then(({ data }) => {
        if (!live) return
        setPopularServices(data.content)
        // Amazon/Daraz-style background pre-warm of the top 4 service detail pages.
        const locId = localStorage.getItem('bb_district_id') || localStorage.getItem('bb_division_id') || ''
        data.content.slice(0, 4).forEach((svc) => {
          prefetchGet(`/services/${svc.id}/details`, locId ? { locationId: locId } : undefined, 2 * 60_000)
        })
      })
      .catch(() => {})
      .finally(() => { if (live) setPopularLoading(false) })

    cachedGet<HomepageMeta>('/public/homepage-meta', undefined, 2 * 60_000)
      .then(({ data }) => {
        if (!live) return
        setMeta(data)
        const firstActive = data.coverageDivisions.find((division) => division.status === 'ACTIVE')
        if (firstActive) setSelectedCoverageId(firstActive.id)
      })
      .catch(() => {})
    return () => { live = false }
  }, [])

  useEffect(() => {
    let live = true
    const refresh = () => {
      if (document.visibilityState !== 'visible') return
      cachedGet<PublicCategory[]>('/categories', undefined, 2 * 60_000).then(({ data }) => {
        if (live) { setCategories(data.filter((category) => !category.parentId)); setCategoryError(false) }
      }).catch(() => { if (live) setCategoryError(true) })
    }
    const timer = window.setInterval(refresh, 2 * 60_000)
    window.addEventListener('focus', refresh)
    return () => { live = false; window.clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])

  useEffect(() => {
    const previousDivisionId = localStorage.getItem('bb_division_id')
    if (divisionId && previousDivisionId && previousDivisionId !== divisionId) {
      localStorage.removeItem('bb_district_id')
      setDistrictId('')
    }
    if (divisionId) localStorage.setItem('bb_division_id', divisionId)
  }, [divisionId])

  useEffect(() => {
    if (!districtId || !allDistricts.length) return
    if (!districts.some((district) => district.id === districtId)) setDistrictId('')
  }, [districtId, districts])

  useEffect(() => {
    if (districtId) localStorage.setItem('bb_district_id', districtId)
    else localStorage.removeItem('bb_district_id')
    const selectedLocation = districtId || divisionId
    if (selectedLocation) localStorage.setItem('bb_service_location', selectedLocation)
    else localStorage.removeItem('bb_service_location')
  }, [divisionId, districtId])

  useEffect(() => {
    const selectedLocation = districtId || divisionId
    if (!selectedLocation) return
    let live = true
    cachedGet<PublicProvider[]>('/providers/featured', {
      limit: 6,
      locationId: selectedLocation,
    }, 60_000)
      .then(({ data }) => { if (live) setProviders(data) })
      .catch(() => { if (live) setProviders([]) })
    return () => { live = false }
  }, [divisionId, districtId])

  const displayCategories = categories.slice(0, 9)
  const adminHeroSource = meta?.siteInfo.homepageHeroImageUrl?.startsWith('https://')
    ? meta.siteInfo.homepageHeroImageUrl
    : ''
  const adminHeroUrl = adminHeroSource
    ? cloudinaryUrl(adminHeroSource, { width: 1600, height: 760, crop: 'fill' })
    : ''
  const heroBgSrc = adminHeroUrl || '/hero-technician.webp'
  const heroBgSrcSet = adminHeroSource.includes('res.cloudinary.com')
    ? [640, 960, 1280, 1600]
      .map((width) => `${cloudinaryUrl(adminHeroSource, { width, height: Math.round(width * 760 / 1600), crop: 'fill' })} ${width}w`)
      .join(', ')
    : undefined
  const primaryPromo = meta?.activePromotions?.[0] || null

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    const next = new URLSearchParams()
    if (query.trim()) next.set('q', query.trim())
    if (divisionId) next.set('divisionId', divisionId)
    if (districtId) next.set('districtId', districtId)
    navigate(`/services?${next.toString()}`)
  }

  function handleCategoryClick(cat: PublicCategory) {
    const next = new URLSearchParams()
    next.set('category', cat.slug)
    if (divisionId) next.set('divisionId', divisionId)
    if (districtId) next.set('districtId', districtId)
    navigate(`/services?${next.toString()}`)
  }

  function handleStepClick(index: number) {
    const locQuery = divisionId ? `?divisionId=${encodeURIComponent(divisionId)}` : ''
    if (index === 0) navigate(`/services${locQuery}`)
    else if (index >= 1 && index <= 4) navigate(`/book${(districtId || divisionId) ? `?locationId=${encodeURIComponent(districtId || divisionId)}` : ''}`)
    else if (index === 5) navigate('/providers')
    else navigate('/services')
  }

  function handleCoveragePick(div: CoverageDivision | null) {
    if (div) setSelectedCoverageId(div.id)
  }

  function handleCheckCoverage(divId: string, status: CoverageDivision['status']) {
    setDivisionId(divId)
    setDistrictId('')
    localStorage.removeItem('bb_district_id')
    localStorage.setItem('bb_service_location', divId)
    const next = new URLSearchParams({ divisionId: divId, availableOnly: status === 'ACTIVE' ? 'true' : 'false' })
    navigate(`/services?${next.toString()}`)
  }

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopiedCode(code)
    setTimeout(() => setCopiedCode((c) => (c === code ? null : c)), 2200)
  }

  return (
    <div className={`bb-site${lang === 'bn' ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        divisionId={divisionId}
        onChangeDivision={(id) => { setDivisionId(id); setDistrictId(''); localStorage.removeItem('bb_district_id'); localStorage.setItem('bb_service_location', id) }}
        onOpenAuth={(mode) => setAuthMode(mode)}
        announcements={meta?.announcements || []}
      />

      <main>
        {/* 1. Full-Width Deep Navy Hero with Blended Technician Visual */}
        <section id="top" className="hp-hero-banner">
          <div className="hp-hero-bg" aria-hidden="true">
            <img src={heroBgSrc} srcSet={heroBgSrcSet} sizes="100vw" alt="" loading="eager" fetchPriority="high" decoding="async" />
            <div className="hp-hero-scrim" />
          </div>

          <div className="bb-container hp-hero-inner">
            <div className="hp-hero-copy">
              <h1>
                {t.hero.headline}{' '}
                <span>{t.hero.headlineAccent}</span>,
                <br />
                {t.hero.headlineLine2}
              </h1>
              <p className="hp-hero-sub">{t.hero.subcopy}</p>

              <form className="hp-search-bar" onSubmit={handleSearchSubmit}>
                <label className="hp-search-input">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    aria-label={t.hero.searchPlaceholder}
                  />
                </label>

                <label className="hp-search-div">
                  <MapPin size={15} />
                  <select
                    value={divisionId}
                    onChange={(e) => { setDivisionId(e.target.value); setDistrictId(''); localStorage.removeItem('bb_district_id') }}
                    aria-label={t.hero.divisionPlaceholder}
                  >
                    <option value="">{t.hero.divisionPlaceholder}</option>
                    {divisions.filter((d) => d.serviceStatus === 'ACTIVE').map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <ChevronDown size={14} className="hp-select-caret" />
                </label>

                {districts.length > 0 && (
                  <label className="hp-search-div hp-search-district">
                    <Building2 size={14} />
                    <select
                      value={districtId}
                      onChange={(e) => { setDistrictId(e.target.value); if (e.target.value) localStorage.setItem('bb_district_id', e.target.value); else localStorage.removeItem('bb_district_id') }}
                      aria-label={t.hero.districtPlaceholder}
                    >
                      <option value="">{t.hero.districtPlaceholder}</option>
                      {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                    <ChevronDown size={14} className="hp-select-caret" />
                  </label>
                )}

                <button type="submit" className="hp-search-btn">
                  {t.hero.searchBtn}
                </button>
              </form>

              <div className="hp-hero-cta-row">
                <button
                  type="button"
                  className="hp-cta-pill"
                  onClick={() => navigate(`/book${(districtId || divisionId) ? `?locationId=${encodeURIComponent(districtId || divisionId)}` : ''}`)}
                >
                  {t.hero.primaryCta} <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Popular Service Categories — Centered Row */}
        <section id="categories" className="hp-band">
          <div className="bb-container">
            <h2 className="hp-title-center">{t.categories.title}</h2>

            {categoriesLoading ? (
              <div className="hp-cat-strip" role="status" aria-label="Loading service categories">
                {Array.from({ length: 9 }, (_, index) => (
                  <div className="hp-cat-card-skel" key={index}><span /><i /></div>
                ))}
              </div>
            ) : categories.length === 0 ? (
              <div className="hp-catalog-empty" role="status">
                <span className="hp-catalog-empty-mark">⌂</span>
                <div>
                  <b>{categoryError ? t.categories.error : t.categories.empty}</b>
                  <small>{categoryError ? 'Please try again shortly.' : 'New home services are being added.'}</small>
                </div>
                <Link className="bb-btn bb-btn-outline bb-btn-sm" to="/services">{t.categories.viewAll}</Link>
              </div>
            ) : (
              <div className="hp-cat-panel">
                <div
                  className="hp-cat-strip"
                  style={{ '--cat-cols': Math.min(displayCategories.length, 9) } as CSSProperties}
                >
                  {displayCategories.map((cat) => {
                    const tone = resolveCategoryTone(cat.slug, cat.iconKey)
                    const CatIcon = resolveCategoryIcon(cat.slug, cat.iconKey)
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        className="hp-cat-card"
                        onClick={() => handleCategoryClick(cat)}
                      >
                        <span
                          className="hp-cat-card-icon"
                          style={{ background: tone.bg, color: tone.fg }}
                        >
                          {cat.imageUrl?.startsWith('https://') ? (
                            <img
                              src={cloudinaryUrl(cat.imageUrl, { width: 96, height: 96, crop: 'fill' })}
                              alt=""
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            <CatIcon size={25} strokeWidth={1.9} />
                          )}
                        </span>
                        <b>{cat.name}</b>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. How It Works — Centered 7-Step Horizontal Flow with Arrows */}
        <section id="how-it-works" className="hp-band hp-band-soft">
          <div className="bb-container">
            <h2 className="hp-title-center">{t.howItWorks.title}</h2>
            <ol className="hp-flow-row">
              {t.howItWorks.steps.map((step, i) => {
                const Icon = HOW_STEP_ICONS[i % HOW_STEP_ICONS.length]
                const tone = HOW_STEP_TONES[i % HOW_STEP_TONES.length]
                return (
                  <Fragment key={step.title}>
                    <li className="hp-flow-step">
                      <button type="button" className="hp-flow-btn" onClick={() => handleStepClick(i)}>
                        <span className="hp-flow-circle" style={{ background: tone.bg, color: tone.fg }}>
                          <Icon size={22} strokeWidth={2} />
                        </span>
                        <span className="hp-flow-label">
                          {i + 1}. {step.title}
                        </span>
                      </button>
                    </li>
                    {i < t.howItWorks.steps.length - 1 && (
                      <li className="hp-flow-arrow" aria-hidden="true">
                        <ArrowRight size={15} />
                      </li>
                    )}
                  </Fragment>
                )
              })}
            </ol>
          </div>
        </section>

        {/* 4. Split Section: Why Choose BashaBondhu? (Dark Navy) + Promo Offer Card */}
        <section id="why-us" className="hp-band hp-split-band">
          <div className="bb-container hp-split-grid">
            <div className="hp-why-dark-card">
              <h2>{t.whyUs.title}</h2>
              <ul className="hp-why-check-grid">
                {t.whyUs.items.map((item) => (
                  <li key={item.title} title={item.text}>
                    <span className="hp-why-check-dot" aria-hidden="true">
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span>{item.title}</span>
                  </li>
                ))}
              </ul>
              <a href="#faq" className="hp-why-learn-btn">
                {t.whyUs.learnMore} <ArrowRight size={15} />
              </a>
            </div>

            <aside className="hp-promo-feature-card">
              <div className="hp-promo-feature-bg" aria-hidden="true">
                <img src={promoHouseImg} alt="" loading="lazy" decoding="async" />
              </div>
              <div className="hp-promo-feature-copy">
                {primaryPromo ? (
                  <>
                    <h3>
                      {lang === 'bn' ? 'পান ' : 'Get '}
                      <span>
                        {primaryPromo.discountType === 'PERCENTAGE'
                          ? `${Number(primaryPromo.discountAmount)}% OFF`
                          : `৳${formatMoney(primaryPromo.discountAmount, lang)} OFF`}
                      </span>
                      <br />
                      {primaryPromo.name}
                    </h3>
                    {primaryPromo.description && <p>{primaryPromo.description}</p>}
                    <button
                      type="button"
                      className="hp-promo-code-btn"
                      onClick={() => copyCode(primaryPromo.code)}
                      title={t.promos.copyCode}
                    >
                      <span>{t.promos.useCode}</span>
                      <code>{copiedCode === primaryPromo.code ? t.promos.copied : primaryPromo.code}</code>
                      {copiedCode === primaryPromo.code ? <Check size={13} /> : <Copy size={13} />}
                    </button>
                  </>
                ) : (
                  <>
                    <h3>
                      {t.promos.fallbackHeadline}
                      <br />
                      <span>{t.promos.fallbackAccent}</span>
                    </h3>
                    <p>{t.promos.fallbackSub}</p>
                  </>
                )}

                <button
                  type="button"
                  className="hp-cta-pill hp-promo-book-btn"
                  onClick={() =>
                    navigate(
                      `/book${divisionId ? `?locationId=${encodeURIComponent(divisionId)}` : ''}${
                        primaryPromo ? `${divisionId ? '&' : '?'}promo=${encodeURIComponent(primaryPromo.code)}` : ''
                      }`,
                    )
                  }
                >
                  {t.promos.bookNow} <ArrowRight size={15} />
                </button>
              </div>
            </aside>
          </div>
        </section>

        {/* 5. Trusted Across Bangladesh — Map + Real Live Stats */}
        <section id="coverage" className="hp-band hp-trust-band">
          <div className="bb-container">
            <h2 className="hp-title-center">{t.coverage.title}</h2>
            <BangladeshCoverageMap
              divisions={meta?.coverageDivisions || []}
              selectedId={selectedCoverageId}
              onSelectDivision={handleCoveragePick}
              onCheckServices={handleCheckCoverage}
              copy={t.coverage}
              lang={lang}
              fallbackProviderCount={providers.length}
            />
          </div>
        </section>

        {/* 6. Popular Services (Live Catalog) */}
        {(popularLoading || popularServices.length > 0) && (
          <section id="popular-services" className="hp-band hp-band-soft">
            <div className="bb-container">
              <div className="hp-head">
                <h2>{t.popularServices.title}</h2>
                <Link className="bb-link-arrow" to={`/services${divisionId ? `?divisionId=${encodeURIComponent(divisionId)}` : ''}`}>
                  {t.popularServices.browseAll} <ArrowRight size={14} />
                </Link>
              </div>

              {popularLoading ? (
                <div className="hp-svc-grid" role="status" aria-label="Loading popular services">
                  {Array.from({ length: 8 }, (_, index) => <div className="hp-service-skeleton" key={index} />)}
                </div>
              ) : (
                <div className="hp-svc-grid">
                  {popularServices.map((svc) => {
                    const priceLabel =
                      svc.pricingMethod === 'QUOTATION_REQUIRED'
                        ? t.popularServices.quoteRequired
                        : svc.pricingMethod === 'INSPECTION_REQUIRED'
                          ? t.popularServices.inspectionRequired
                          : svc.startingPrice == null
                            ? t.searchResults.priceOnRequest
                            : svc.pricingMethod === 'FIXED_PRICE'
                              ? `৳${formatMoney(svc.startingPrice, lang)}`
                              : t.searchResults.fromPrice(formatMoney(svc.startingPrice, lang))
                    return (
                      <Link
                        key={svc.id}
                        className={`hp-svc-card${svc.imageUrl?.startsWith('https://') ? ' has-image' : ''}`}
                        to={`/services/${svc.id}${(districtId || divisionId) ? `?locationId=${districtId || divisionId}` : ''}`}
                        onMouseEnter={() => prefetchGet(`/services/${svc.id}/details`, (districtId || divisionId) ? { locationId: districtId || divisionId } : undefined, 120_000)}
                        onFocus={() => prefetchGet(`/services/${svc.id}/details`, (districtId || divisionId) ? { locationId: districtId || divisionId } : undefined, 120_000)}
                        onTouchStart={() => prefetchGet(`/services/${svc.id}/details`, (districtId || divisionId) ? { locationId: districtId || divisionId } : undefined, 120_000)}
                      >
                        {svc.imageUrl?.startsWith('https://') ? (
                          <div className="hp-svc-thumb">
                            <img src={cloudinaryUrl(svc.imageUrl, { width: 420, height: 250, crop: 'fill' })} alt={svc.name} loading="lazy" decoding="async" />
                          </div>
                        ) : (
                          <div className="hp-svc-thumb hp-svc-thumb-empty" aria-label={lang === 'bn' ? 'সার্ভিসের ছবি নেই' : 'No service image available'}>
                            <span className="hp-svc-fallback-icon"><Briefcase size={22} strokeWidth={1.7} /></span>
                            <small>{lang === 'bn' ? 'ছবি নেই' : 'No image available'}</small>
                          </div>
                        )}
                        <div className="hp-svc-body">
                          <h3>{svc.name}</h3>
                          <p>{svc.description}</p>
                          <div className="hp-svc-foot">
                            <strong>{priceLabel}</strong>
                            {svc.estimatedMinutes && <span><Clock3 size={12} />{svc.estimatedMinutes} min</span>}
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 7. Featured Professionals */}
        {providers.length > 0 && (
          <section id="professionals" className="hp-band">
            <div className="bb-container">
              <div className="hp-head">
                <h2>{t.professionals.title}</h2>
                <Link className="bb-link-arrow" to={`/providers${(districtId || divisionId) ? `?locationId=${encodeURIComponent(districtId || divisionId)}` : ''}`}>
                  {t.professionals.viewAll} <ArrowRight size={14} />
                </Link>
              </div>
              <div className="hp-pro-grid">
                {providers.map((pro) => (
                  <article key={pro.id} className="hp-pro-card">
                    <div className="hp-pro-top">
                      <span className="bb-pro-avatar">
                        {pro.photoUrl ? (
                          <img src={cloudinaryUrl(pro.photoUrl, { width: 160, height: 160, crop: 'fill', gravity: 'face' })} alt={pro.displayName} loading="lazy" decoding="async" />
                        ) : (
                          initialsOf(pro.displayName)
                        )}
                      </span>
                      <div>
                        <div className="bb-pro-name-row">
                          <h3>{pro.displayName}</h3>
                          {pro.verified && (
                            <span className="bb-verified-chip">
                              <BadgeCheck size={12} />{t.professionals.verifiedBadge}
                            </span>
                          )}
                        </div>
                        <small>{formatExperience(pro.experienceMonths, lang, pro.yearsOfExperience)}</small>
                      </div>
                    </div>
                    <div className="hp-pro-stats">
                      <span>
                        <Star size={14} className="bb-star-icon" />
                        {pro.averageRating != null
                          ? t.professionals.ratingReviews(pro.averageRating.toFixed(1), pro.reviewCount)
                          : t.professionals.noReviewsYet}
                      </span>
                      <span>
                        <Briefcase size={14} />
                        {t.professionals.jobsCompleted(pro.completedJobs)}
                      </span>
                    </div>
                    <div className="hp-pro-areas">
                      <MapPin size={13} />
                      <span>{pro.serviceAreas.slice(0, 3).join(', ') || t.professionals.newMember}</span>
                    </div>
                    <Link
                      className="bb-btn bb-btn-outline bb-btn-sm"
                      to={`/providers/${pro.id}`}
                      onMouseEnter={() => prefetchGet(`/providers/${pro.id}/profile`, undefined, 120_000)}
                    >
                      {t.professionals.viewProfile}
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 8. Customer Reviews (Shown when live reviews exist) */}
        {meta?.testimonials && meta.testimonials.length > 0 && (
          <section id="testimonials" className="hp-band hp-band-soft">
            <div className="bb-container">
              <h2 className="hp-title-center">{t.testimonials.title}</h2>
              <div className="hp-test-grid">
                {meta.testimonials.map((item) => (
                  <article key={item.id} className="hp-test-card">
                    <div style={{ display: 'flex', gap: 2, color: '#c4870b' }}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} size={14} fill={i < item.rating ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                    <blockquote>“{item.body}”</blockquote>
                    <footer>
                      <span className="bb-avatar-sm">{initialsOf(item.customerName)}</span>
                      <div>
                        <b>{item.customerName}</b>
                        <small>{item.serviceName} · {formatDate(item.createdAt, lang)}</small>
                      </div>
                    </footer>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 9. Become a Provider CTA */}
        <section id="become-provider" className="hp-band">
          <div className="bb-container">
            <div className="hp-provider-banner">
              <div className="hp-provider-copy">
                <h2>{t.providerCta.title}</h2>
                <p>{t.providerCta.body}</p>
                <ul>
                  {t.providerCta.points.map((point) => (
                    <li key={point}><Check size={15} /><span>{point}</span></li>
                  ))}
                </ul>
                <div className="hp-provider-actions">
                  <Link to="/provider" className="bb-btn bb-btn-primary">
                    {t.providerCta.primaryBtn} <ArrowRight size={15} />
                  </Link>
                  <a href="#how-it-works" className="bb-btn bb-btn-outline">
                    {t.providerCta.secondaryBtn}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10. FAQ */}
        <section id="faq" className="hp-band hp-band-soft">
          <div className="bb-container hp-faq-grid">
            <div className="hp-faq-intro">
              <h2>{t.faq.title}</h2>
              <p>{t.faq.subtitle}</p>
              <a className="bb-link-arrow" href="#contact">{t.faq.contactLink}</a>
            </div>
            <div className="hp-faq-list">
              {t.faq.items.map((item, idx) => (
                <details key={item.q} open={idx === 0}>
                  <summary>
                    <span>{item.q}</span>
                    <ChevronDown size={16} />
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <CustomerFooter lang={lang} siteInfo={meta?.siteInfo} />

      {authMode && (
        <CustomerAuthModal
          initialMode={authMode}
          onClose={() => {
            setAuthMode(null)
            if (window.location.search) navigate('/', { replace: true })
          }}
        />
      )}
    </div>
  )
}
