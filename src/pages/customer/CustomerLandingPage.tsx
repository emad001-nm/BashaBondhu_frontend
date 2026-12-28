import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  FileCheck2,
  Headphones,
  LockKeyhole,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Tag,
  Wallet,
} from 'lucide-react'
import { cachedGet, type Page, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import BangladeshCoverageMap from './BangladeshCoverageMap'
import {
  cloudinaryUrl,
  formatDate,
  formatExperience,
  formatMoney,
  initialsOf,
  resolveCategoryIcon,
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

  const [categories, setCategories] = useState<PublicCategory[]>([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoryError, setCategoryError] = useState(false)
  const [popularServices, setPopularServices] = useState<PopularCatalogItem[]>([])
  const [popularLoading, setPopularLoading] = useState(true)
  const [divisions, setDivisions] = useState<PublicLocation[]>([])
  const [districts, setDistricts] = useState<PublicLocation[]>([])
  const [divisionId, setDivisionId] = useState(() => localStorage.getItem('bb_division_id') || '')
  const [districtId, setDistrictId] = useState('')
  const [query, setQuery] = useState('')
  const [meta, setMeta] = useState<HomepageMeta | null>(null)
  const [providers, setProviders] = useState<PublicProvider[]>([])
  const [selectedCoverageId, setSelectedCoverageId] = useState('')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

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
          if (current && data.some((division) => division.id === current)) return current
          return data.find((division) => division.name.toLowerCase().includes('dhaka'))?.id || ''
        })
      })
      .catch(() => {})

    cachedGet<Page<PopularCatalogItem>>('/services/catalog', { size: 6, sort: 'POPULARITY' }, 60_000)
      .then(({ data }) => { if (live) setPopularServices(data.content) })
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
    setDistrictId('')
    setDistricts([])
    if (divisionId) {
      localStorage.setItem('bb_division_id', divisionId)
      localStorage.setItem('bb_service_location', divisionId)
      cachedGet<PublicLocation[]>('/locations', { level: 'DISTRICT', parentId: divisionId }, 10 * 60_000)
        .then(({ data }) => { if (live) setDistricts(data) })
        .catch(() => {})
    }
    return () => { live = false }
  }, [divisionId])

  useEffect(() => {
    let live = true
    cachedGet<PublicProvider[]>('/providers/featured', {
      limit: 6,
      ...(divisionId ? { locationId: divisionId } : {}),
    }, 60_000)
      .then(({ data }) => { if (live) setProviders(data) })
      .catch(() => { if (live) setProviders([]) })
    return () => { live = false }
  }, [divisionId])

  const displayCategories = categories.slice(0, 10)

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

  function handleCoveragePick(div: CoverageDivision | null) {
    if (div) setSelectedCoverageId(div.id)
  }

  function handleCheckCoverage(divId: string) {
    setDivisionId(divId)
    navigate(`/services?divisionId=${encodeURIComponent(divId)}`)
  }

  function copyCode(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopiedCode(code)
    setTimeout(() => setCopiedCode((c) => (c === code ? null : c)), 2000)
  }

  const whyIcons = [ShieldCheck, Wallet, CalendarDays, MapPin, LockKeyhole, Headphones, Camera, FileCheck2]

  return (
    <div className={`bb-site${lang === 'bn' ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        divisionId={divisionId}
        onChangeDivision={(id) => { setDivisionId(id); setDistrictId('') }}
        onOpenAuth={(mode) => setAuthMode(mode)}
        announcements={meta?.announcements || []}
      />

      <main>
        {/* Hero */}
        <section id="top" className="hp-hero">
          <div className={`bb-container hp-hero-grid${meta?.siteInfo.homepageHeroImageUrl?.startsWith('https://') ? ' has-image' : ''}`}>
            <div>
              <h1>
                {t.hero.headline}{' '}
                <span>{t.hero.headlineAccent}</span>
              </h1>
              <p className="hp-hero-sub">{t.hero.subcopy}</p>

              <form className="hp-search" onSubmit={handleSearchSubmit}>
                <label className="hp-search-field">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    aria-label={t.hero.searchPlaceholder}
                  />
                </label>

                <label className="hp-search-select">
                  <MapPin size={14} />
                  <select
                    value={divisionId}
                    onChange={(e) => setDivisionId(e.target.value)}
                    aria-label={t.hero.divisionPlaceholder}
                  >
                    <option value="">{t.hero.divisionPlaceholder}</option>
                    {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </label>

                {districts.length > 0 && (
                  <label className="hp-search-select">
                    <Building2 size={14} />
                    <select
                      value={districtId}
                      onChange={(e) => setDistrictId(e.target.value)}
                      aria-label={t.hero.districtPlaceholder}
                    >
                      <option value="">{t.hero.districtPlaceholder}</option>
                      {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </label>
                )}

                <button type="submit" className="bb-btn bb-btn-primary">
                  {t.hero.searchBtn}
                </button>
              </form>

              <div className="hp-hero-meta">
                <button
                  type="button"
                  className="bb-btn bb-btn-navy bb-btn-sm"
                  onClick={() => navigate(`/book${divisionId ? `?locationId=${encodeURIComponent(divisionId)}` : ''}`)}
                >
                  {t.hero.primaryCta}
                </button>
                <span className="hp-hero-note">
                  {t.hero.trustVerified} · {t.hero.trustTransparent} · {t.hero.trustSupport}
                </span>
              </div>
            </div>
            {meta?.siteInfo.homepageHeroImageUrl?.startsWith('https://') && (
              <div className="hp-photo">
                <img src={cloudinaryUrl(meta.siteInfo.homepageHeroImageUrl, { width: 1200, crop: 'limit' })} alt="Home service professional" fetchPriority="high" decoding="async" />
              </div>
            )}
          </div>
        </section>

        {/* Categories */}
        <section id="categories" className="hp-section">
          <div className="bb-container">
            <div className="hp-head">
              <h2>{t.categories.title}</h2>
              <Link className="bb-link-arrow" to="/services">
                {t.categories.viewAll}
              </Link>
            </div>
            {categoriesLoading ? (
              <div className="hp-cat-skeleton-row" role="status" aria-label="Loading service categories">
                {Array.from({ length: 6 }, (_, index) => <div className="hp-category-skeleton" key={index}><span/><i/></div>)}
              </div>
            ) : categories.length === 0 ? (
              <div className="hp-catalog-empty" role="status"><span className="hp-catalog-empty-mark">⌂</span><div><b>{categoryError ? t.categories.error : t.categories.empty}</b><small>{categoryError ? 'Please try again shortly.' : 'New home services are being added.'}</small></div><Link className="bb-btn bb-btn-secondary bb-btn-sm" to="/services">{t.categories.viewAll}</Link></div>
            ) : <div className="hp-cat-marquee" aria-label={t.categories.title}>
              <div className="hp-cat-track">
                {[...displayCategories, ...displayCategories].map((cat, idx) => {
                  const Icon = resolveCategoryIcon(cat.slug, cat.iconKey)
                  const isDuplicate = idx >= displayCategories.length
                  return (
                    <button
                      key={`${cat.id}-${idx}`}
                      type="button"
                      className="hp-cat-tile"
                      tabIndex={isDuplicate ? -1 : 0}
                      aria-hidden={isDuplicate || undefined}
                      onClick={() => handleCategoryClick(cat)}
                    >
                      <span className="hp-cat-icon">
                        {cat.imageUrl?.startsWith('https://') ? <img src={cloudinaryUrl(cat.imageUrl, { width: 96, height: 96, crop: 'fill' })} alt="" loading="lazy" decoding="async" /> : <Icon size={18} strokeWidth={1.8} />}
                      </span>
                      <b>{cat.name}</b>
                    </button>
                  )
                })}
              </div>
            </div>}
          </div>
        </section>

        {/* Popular Services */}
        <section className="hp-section hp-section-tint">
          <div className="bb-container">
            <div className="hp-head">
              <div>
                <h2>{t.popularServices.title}</h2>
              </div>
              <Link className="bb-link-arrow" to="/services">
                {t.popularServices.browseAll}
              </Link>
            </div>

            {popularLoading ? (
              <div className="hp-svc-grid" role="status" aria-label="Loading popular services">
                {Array.from({ length: 6 }, (_, index) => <div className="hp-service-skeleton" key={index}/>) }
              </div>
            ) : popularServices.length > 0 ? (
              <div className="hp-svc-grid">
                {popularServices.map((svc) => {
                  const Icon = resolveCategoryIcon(svc.categorySlug)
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
                    <Link key={svc.id} className="hp-svc-card" to={`/services/${svc.id}${divisionId ? `?locationId=${divisionId}` : ''}`}>
                      <div className="hp-svc-thumb">
                        {svc.imageUrl?.startsWith('https://') ? (
                          <img src={cloudinaryUrl(svc.imageUrl, { width: 480, height: 320, crop: 'fill' })} alt={svc.name} loading="lazy" decoding="async" />
                        ) : (
                          <Icon size={26} strokeWidth={1.6} />
                        )}
                      </div>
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
            ) : (
              <div className="bb-empty-row">
                <span className="bb-empty-icon"><Search size={18} /></span>
                <div>
                  <b>{t.popularServices.empty}</b>
                  <p>{t.popularServices.emptySub}</p>
                </div>
                <Link className="bb-btn bb-btn-outline bb-btn-sm" to="/services">
                  {t.categories.viewAll}
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* How It Works (7 Steps) */}
        <section id="how-it-works" className="hp-section">
          <div className="bb-container">
            <div className="hp-head">
              <h2>{t.howItWorks.title}</h2>
            </div>
            <ol className="hp-steps-list">
              {t.howItWorks.steps.map((step, i) => (
                <li key={step.title} className="hp-step">
                  <span className="hp-step-num">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Featured Professionals */}
        <section id="professionals" className="hp-section hp-section-tint">
          <div className="bb-container">
            <div className="hp-head">
              <div>
                <h2>{t.professionals.title}</h2>
              </div>
              <Link className="bb-link-arrow" to="/providers">
                Find professionals
              </Link>
            </div>
            {providers.length > 0 ? (
              <div className="hp-pro-grid">
                {providers.map((pro) => (
                  <article key={pro.id} className="hp-pro-card">
                    <div className="hp-pro-top">
                      <span className="bb-pro-avatar">
                        {pro.photoUrl ? <img src={cloudinaryUrl(pro.photoUrl, { width: 160, height: 160, crop: 'fill', gravity: 'face' })} alt={pro.displayName} loading="lazy" decoding="async" /> : initialsOf(pro.displayName)}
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
                    <Link className="bb-btn bb-btn-outline bb-btn-sm" to={`/providers/${pro.id}`}>
                      {t.professionals.viewProfile}
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <div className="bb-empty-row">
                <span className="bb-empty-icon"><BadgeCheck size={18} /></span>
                <div>
                  <b>{t.professionals.emptyTitle}</b>
                  <p>{t.professionals.emptyBody}</p>
                </div>
                <Link className="bb-btn bb-btn-outline bb-btn-sm" to="/providers">
                  Browse providers
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Why Choose BashaBondhu */}
        <section id="why-us" className="hp-section">
          <div className="bb-container">
            <div className="hp-head">
              <h2>{t.whyUs.title}</h2>
            </div>
            <div className="hp-why-grid">
              {t.whyUs.items.map((item, idx) => {
                const Icon = whyIcons[idx % whyIcons.length]
                return (
                  <div key={item.title} className="hp-why-item">
                    <span className="hp-why-icon"><Icon size={18} strokeWidth={1.9} /></span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Coverage Divisions Grid */}
        <section id="coverage" className="hp-section hp-section-tint">
          <div className="bb-container">
            <div className="hp-head">
              <h2>{t.coverage.title}</h2>
            </div>
            <BangladeshCoverageMap
              divisions={meta?.coverageDivisions || []}
              selectedId={selectedCoverageId}
              onSelectDivision={handleCoveragePick}
              onCheckServices={handleCheckCoverage}
              copy={t.coverage}
              lang={lang}
            />
          </div>
        </section>

        {/* Promotions & Testimonials */}
        {(meta?.activePromotions?.length || 0) > 0 && (
          <section className="hp-section">
            <div className="bb-container">
              <div className="hp-head">
                <h2>{t.promos.title}</h2>
              </div>
              <div className="hp-promo-grid">
                {meta!.activePromotions.map((promo) => (
                  <article key={promo.id} className="hp-promo-card">
                    <div className="hp-promo-top">
                      <span className="hp-promo-badge">
                        <Tag size={12} />
                        {promo.discountType === 'PERCENTAGE'
                          ? `${Number(promo.discountAmount)}% OFF`
                          : `৳${formatMoney(promo.discountAmount, lang)} OFF`}
                      </span>
                      <small style={{ color: 'var(--bb-muted)', fontSize: 12 }}>
                        {t.promos.validUntil(formatDate(promo.expiresOn, lang))}
                      </small>
                    </div>
                    <h3>{promo.name}</h3>
                    {promo.description && <p>{promo.description}</p>}
                    <div className="hp-promo-code">
                      <code>{promo.code}</code>
                      <button type="button" className="bb-btn bb-btn-outline bb-btn-sm" onClick={() => copyCode(promo.code)}>
                        {copiedCode === promo.code ? <Check size={13} /> : <Copy size={13} />}
                        {copiedCode === promo.code ? t.promos.copied : t.promos.copyCode}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className={`hp-section${(meta?.activePromotions?.length || 0) > 0 ? ' hp-section-tint' : ''}`}>
          <div className="bb-container">
            <div className="hp-head">
              <h2>{t.testimonials.title}</h2>
            </div>
            {meta?.testimonials && meta.testimonials.length > 0 ? (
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
            ) : (
              <div className="bb-empty-row">
                <span className="bb-empty-icon"><Star size={18} /></span>
                <div>
                  <b>{t.testimonials.emptyTitle}</b>
                  <p>{t.testimonials.emptyBody}</p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Become a Provider */}
        <section id="become-provider" className="hp-section">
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
                    {t.providerCta.primaryBtn}
                  </Link>
                  <a href="#how-it-works" className="bb-btn bb-btn-outline">
                    {t.providerCta.secondaryBtn}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="hp-section hp-section-tint">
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
