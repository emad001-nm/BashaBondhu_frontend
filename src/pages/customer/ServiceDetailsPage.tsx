import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Clock3,
  FileText,
  Layers,
  MapPin,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react'
import { cachedGet, prefetchGet, readCachedSync, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import {
  cloudinaryUrl,
  formatDate,
  formatExperience,
  formatMoney,
  initialsOf,
  resolveCategoryIcon,
  type HomepageMeta,
  type PublicProvider,
} from './homepageData'
import { type SiteLanguage } from './homepageI18n'
import './service-details.css'

type DetailTab = 'overview' | 'tasks' | 'faq' | 'reviews'

interface ServiceDetailsData {
  id: string
  categorySlug: string
  categoryName: string
  parentCategorySlug: string
  parentCategoryName: string
  imageUrl: string | null
  iconKey: string | null
  name: string
  slug: string
  description: string
  pricingMethod: 'FIXED_PRICE' | 'STARTING_FROM' | 'QUOTATION_REQUIRED' | 'INSPECTION_REQUIRED'
  startingPrice: number | null
  estimatedMinutes: number | null
  includedTasks: string[]
  excludedTasks: string[]
  requirements: string[]
  warrantyEligible: boolean
  warrantyDurationDays: number | null
  warrantyTerms: string | null
  averageRating: number | null
  reviewCount: number
  bookingCount: number
  coverageStatus: 'ACTIVE' | 'COMING_SOON' | 'NOT_AVAILABLE' | 'UNSPECIFIED'
  bookable: boolean
  availableLocations: { id: string; name: string; level: string; status: string }[]
  availableProviders: PublicProvider[]
  reviews: { id: string; reviewerName: string; rating: number; body: string; createdAt: string }[]
  faqs: { question: string; answer: string }[]
}

function formatDuration(minutes: number | null, bn: boolean) {
  if (!minutes) return null
  if (minutes < 60) return bn ? `${minutes} মিনিট` : `${minutes} min`
  const hrs = minutes / 60
  if (Number.isInteger(hrs)) return bn ? `${hrs} ঘণ্টা` : `${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`
  const whole = Math.floor(hrs)
  return bn ? `${whole}–${whole + 1} ঘণ্টা` : `${whole}–${whole + 1} hrs`
}

export default function ServiceDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()

  const [lang, setLang] = useState<SiteLanguage>(() => (localStorage.getItem('bb_lang') === 'bn' ? 'bn' : 'en'))
  useEffect(() => {
    localStorage.setItem('bb_lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const bn = lang === 'bn'

  const [tab, setTab] = useState<DetailTab>('overview')
  const [locationId, setLocationId] = useState(() => params.get('locationId') || localStorage.getItem('bb_division_id') || '')
  const [divisions, setDivisions] = useState<PublicLocation[]>(() => readCachedSync<PublicLocation[]>('/locations', { level: 'DIVISION' }) || [])
  const [locationPath, setLocationPath] = useState<PublicLocation[]>(() => locationId ? readCachedSync<PublicLocation[]>(`/locations/${locationId}/path`) || [] : [])
  const [meta, setMeta] = useState<HomepageMeta | null>(() => readCachedSync<HomepageMeta>('/public/homepage-meta'))
  const [data, setData] = useState<ServiceDetailsData | null>(() =>
    id ? readCachedSync<ServiceDetailsData>(`/services/${id}/details`, locationId ? { locationId } : undefined) : null,
  )
  const [loading, setLoading] = useState(
    () => !(id && readCachedSync<ServiceDetailsData>(`/services/${id}/details`, locationId ? { locationId } : undefined)),
  )
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)

  useEffect(() => {
    let live = true
    Promise.allSettled([
      cachedGet<PublicLocation[]>('/locations', { level: 'DIVISION' }, 10 * 60_000),
      cachedGet<HomepageMeta>('/public/homepage-meta', undefined, 2 * 60_000),
    ]).then(([divRes, metaRes]) => {
      if (!live) return
      if (divRes.status === 'fulfilled') setDivisions(divRes.value.data)
      if (metaRes.status === 'fulfilled') setMeta(metaRes.value.data)
    })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (!locationId) { setLocationPath([]); return }
    let live = true
    const cached = readCachedSync<PublicLocation[]>(`/locations/${locationId}/path`)
    if (cached) setLocationPath(cached)
    cachedGet<PublicLocation[]>(`/locations/${locationId}/path`, undefined, 10 * 60_000)
      .then(({ data: path }) => { if (live) setLocationPath(path) })
      .catch(() => { if (live && !cached) setLocationPath([]) })
    return () => { live = false }
  }, [locationId])

  useEffect(() => {
    if (!id) return
    let live = true
    const cached = readCachedSync<ServiceDetailsData>(`/services/${id}/details`, locationId ? { locationId } : undefined)
    if (cached) {
      setData(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }
    setError('')
    cachedGet<ServiceDetailsData>(`/services/${id}/details`, locationId ? { locationId } : undefined, 2 * 60_000)
      .then(({ data: payload }) => {
        if (live) setData(payload)
      })
      .catch(() => {
        if (live && !cached) {
          setData(null)
          setError(bn ? 'সেবার তথ্য পাওয়া যায়নি।' : 'This service could not be found or is inactive.')
        }
      })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, locationId, bn])

  function changeLocation(nextId: string) {
    setLocationId(nextId)
    if (nextId) {
      localStorage.setItem('bb_division_id', nextId)
      localStorage.setItem('bb_service_location', nextId)
      localStorage.removeItem('bb_district_id')
      setParams({ locationId: nextId }, { replace: true })
    } else {
      setParams({}, { replace: true })
    }
  }

  function handleAction(action: 'book' | 'quote') {
    if (!data?.bookable) return
    if (locationId) localStorage.setItem('bb_service_location', locationId)
    navigate(`/book?serviceId=${encodeURIComponent(data.id)}&mode=${action}${locationId ? `&locationId=${encodeURIComponent(locationId)}` : ''}`)
  }

  const durationLabel = data ? formatDuration(data.estimatedMinutes, bn) : null
  const priceLabel = !data
    ? ''
    : data.startingPrice == null
      ? (bn ? 'কোটেশন প্রয়োজন' : 'Quote on request')
      : data.pricingMethod === 'FIXED_PRICE'
        ? `৳${formatMoney(data.startingPrice, lang)}`
        : `৳${formatMoney(data.startingPrice, lang)}+`

  const locationSummary = locationPath.length
    ? locationPath.map((location) => location.name).join(' › ')
    : data?.availableLocations.length
      ? data.availableLocations.slice(0, 3).map((l) => l.name).join(', ')
      : (divisions.find((d) => d.id === locationId)?.name || (bn ? 'এলাকা বেছে নিন' : 'Select area'))
  const selectedDivisionId = locationPath.find((location) => location.level === 'DIVISION')?.id
    || (divisions.some((division) => division.id === locationId) ? locationId : localStorage.getItem('bb_division_id') || '')

  return (
    <div className={`bb-site${bn ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        divisionId={selectedDivisionId}
        onChangeDivision={changeLocation}
        onOpenAuth={(mode) => setAuthMode(mode)}
        announcements={meta?.announcements || []}
      />

      <main className="bb-container sd-main">
        {loading ? (
          <div className="bb-empty-card">{bn ? 'লোড হচ্ছে…' : 'Loading service details…'}</div>
        ) : error || !data ? (
          <div className="bb-empty-card">
            <b>{error || 'Service not found'}</b>
            <Link className="bb-btn bb-btn-outline bb-btn-sm" to="/services">
              {bn ? 'সব সেবায় ফিরে যান' : 'Back to All Services'}
            </Link>
          </div>
        ) : (
          <div className="sd-shell">
            {/* Top Split Hero Card */}
            <header className="sd-hero-card">
              <div className="sd-hero-media">
                {data.imageUrl?.startsWith('https://') ? (
                  <img src={cloudinaryUrl(data.imageUrl, { width: 720, height: 480, crop: 'fill' })} alt={data.name} decoding="async" />
                ) : (() => {
                  const FallbackIcon = resolveCategoryIcon(data.categorySlug, data.iconKey)
                  return (
                    <span className="sd-hero-fallback">
                      <FallbackIcon size={44} strokeWidth={1.6} />
                      <small>{data.categoryName}</small>
                    </span>
                  )
                })()}
              </div>

              <div className="sd-hero-info">
                <div className="sd-title-row">
                  <h1>{data.name}</h1>
                  {data.coverageStatus === 'ACTIVE' && (
                    <BadgeCheck size={21} className="sd-verified-mark" aria-label="Verified active service" />
                  )}
                </div>
                <p className="sd-hero-subtitle">{data.description}</p>

                <div className="sd-hero-rating">
                  <Star size={16} className={data.averageRating != null ? 'bb-star-icon' : ''} />
                  {data.averageRating != null ? (
                    <>
                      <b>{data.averageRating.toFixed(1)}</b>
                      <span>({data.reviewCount} {bn ? 'রিভিউ' : data.reviewCount === 1 ? 'review' : 'reviews'})</span>
                    </>
                  ) : (
                    <span>{bn ? 'এখনো রিভিউ নেই' : 'No reviews yet'}</span>
                  )}
                </div>

                <div className="sd-hero-price-row">
                  <strong>{priceLabel}</strong>
                  {durationLabel && (
                    <>
                      <span className="sd-pipe" aria-hidden="true" />
                      <span className="sd-hero-duration"><Clock3 size={15} /> {durationLabel}</span>
                    </>
                  )}
                </div>

                <div className="sd-hero-actions">
                  <button
                    type="button"
                    className="sd-btn-book"
                    disabled={!data.bookable}
                    onClick={() => handleAction('book')}
                  >
                    {bn ? 'এখনই বুক করুন' : 'Book Now'}
                  </button>
                  <button
                    type="button"
                    className="sd-btn-quote"
                    disabled={!data.bookable}
                    onClick={() => handleAction('quote')}
                  >
                    {bn ? 'কোটেশন চান' : 'Request Quotation'}
                  </button>
                </div>

                <div className="sd-hero-area-row">
                  <label className="sd-area-select">
                    <MapPin size={14} />
                    <select value={selectedDivisionId} onChange={(e) => changeLocation(e.target.value)} aria-label="Select service area">
                      <option value="">{bn ? 'এলাকা বেছে নিন' : 'Choose division'}</option>
                      {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                    <ChevronDown size={13} />
                  </label>
                  <span className={`sd-area-status${data.bookable ? ' is-ok' : ''}`}>
                    {!locationId
                      ? (bn ? 'বুকিংয়ের জন্য এলাকা বেছে নিন' : 'Pick a location to book')
                      : data.bookable
                        ? (bn ? 'এই এলাকায় চালু আছে' : 'Available in selected area')
                        : (bn ? 'এই এলাকায় চালু নয়' : 'Unavailable in selected area')}
                  </span>
                </div>
              </div>
            </header>

            {/* Tab Bar */}
            <nav className="sd-tabs" role="tablist" aria-label="Service details tabs">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'overview'}
                className={tab === 'overview' ? 'is-active' : ''}
                onClick={() => setTab('overview')}
              >
                {bn ? 'ওভারভিউ' : 'Overview'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'tasks'}
                className={tab === 'tasks' ? 'is-active' : ''}
                onClick={() => setTab('tasks')}
              >
                {bn ? 'অন্তর্ভুক্ত কাজ' : 'Included Tasks'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'faq'}
                className={tab === 'faq' ? 'is-active' : ''}
                onClick={() => setTab('faq')}
              >
                {bn ? 'প্রশ্নোত্তর' : 'FAQ'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'reviews'}
                className={tab === 'reviews' ? 'is-active' : ''}
                onClick={() => setTab('reviews')}
              >
                {bn ? 'রিভিউ' : 'Reviews'}
                {data.reviewCount > 0 && <small>{data.reviewCount}</small>}
              </button>
            </nav>

            {/* Tab Content */}
            <div className="sd-tab-body">
              {tab === 'overview' && (
                <>
                  <section className="sd-overview-section">
                    <h2>{bn ? 'সেবার বিবরণ' : 'Service Description'}</h2>
                    <p className="sd-desc">{data.description}</p>
                  </section>

                  <div className="sd-overview-split">
                    <section>
                      <h2>{bn ? 'অন্তর্ভুক্ত কাজ' : 'Included Tasks'}</h2>
                      {data.includedTasks.length > 0 ? (
                        <ul className="sd-check-list">
                          {data.includedTasks.map((task, i) => (
                            <li key={i}>
                              <CheckCircle2 size={17} />
                              <span>{task}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="bb-muted-note">
                          {bn ? 'বুকিং নিশ্চিতের আগে কাজের সম্পূর্ণ তালিকা শেয়ার করা হবে।' : 'Full task scope is confirmed with your selected provider before work begins.'}
                        </p>
                      )}
                    </section>

                    <aside className="sd-info-panel">
                      <h2>{bn ? 'সেবার তথ্য' : 'Service Info'}</h2>
                      <ul className="sd-info-list">
                        <li>
                          <Layers size={16} />
                          <span>
                            {bn ? 'ক্যাটাগরি: ' : 'Category: '}
                            <b>{data.categoryName}</b>
                          </span>
                        </li>
                        <li>
                          <MapPin size={16} />
                          <span>
                            {bn ? 'এলাকা: ' : 'Locations: '}
                            <b>{locationSummary}</b>
                          </span>
                        </li>
                        <li>
                          <ShieldCheck size={16} />
                          <span>
                            {bn ? 'ওয়ারেন্টি: ' : 'Warranty: '}
                            <b>
                              {data.warrantyEligible
                                ? (data.warrantyDurationDays ? `${data.warrantyDurationDays} ${bn ? 'দিন' : 'Days'}` : (bn ? 'প্রযোজ্য' : 'Included'))
                                : (bn ? 'প্রযোজ্য নয়' : 'Not specified')}
                            </b>
                          </span>
                        </li>
                        <li>
                          <Briefcase size={16} />
                          <span>
                            {bn ? 'মোট বুকিং: ' : 'Bookings: '}
                            <b>{data.bookingCount}</b>
                          </span>
                        </li>
                      </ul>
                    </aside>
                  </div>

                  {/* Customer Reviews Preview */}
                  <section className="sd-reviews-preview">
                    <div className="sd-reviews-head">
                      <div>
                        <h2>{bn ? 'গ্রাহকের রিভিউ' : 'Customer Reviews'}</h2>
                        <div className="sd-reviews-score">
                          {data.averageRating != null ? (
                            <>
                              <strong>{data.averageRating.toFixed(1)}</strong>
                              <span className="sd-stars-row">
                                {Array.from({ length: 5 }, (_, i) => (
                                  <Star key={i} size={15} fill={i < Math.round(data.averageRating!) ? 'currentColor' : 'none'} />
                                ))}
                              </span>
                              <small>({data.reviewCount} {bn ? 'রিভিউ' : 'reviews'})</small>
                            </>
                          ) : (
                            <small>{bn ? 'এখনো রিভিউ নেই' : 'No published reviews yet'}</small>
                          )}
                        </div>
                      </div>
                      <button type="button" className="sd-view-all-btn" onClick={() => setTab('reviews')}>
                        {bn ? 'সব রিভিউ দেখুন' : 'View All Reviews'} <ArrowRight size={14} />
                      </button>
                    </div>

                    {data.reviews.length > 0 && (
                      <div className="sd-review-list">
                        {data.reviews.slice(0, 2).map((rev) => (
                          <article key={rev.id} className="sd-review-card">
                            <span className="sd-rev-avatar">{initialsOf(rev.reviewerName)}</span>
                            <div className="sd-rev-content">
                              <div className="sd-rev-top">
                                <b>{rev.reviewerName}</b>
                                <small>{formatDate(rev.createdAt, lang)}</small>
                              </div>
                              <div className="sd-stars-row">
                                {Array.from({ length: 5 }, (_, i) => (
                                  <Star key={i} size={13} fill={i < rev.rating ? 'currentColor' : 'none'} />
                                ))}
                              </div>
                              <p>{rev.body}</p>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                </>
              )}

              {tab === 'tasks' && (
                <div className="sd-tasks-pane">
                  <div className="sd-tasks-grid">
                    <div className="sd-task-box is-yes">
                      <h3>{bn ? 'অন্তর্ভুক্ত' : 'Included Tasks'}</h3>
                      {data.includedTasks.length > 0 ? (
                        <ul className="sd-check-list">
                          {data.includedTasks.map((task, i) => (
                            <li key={i}><CheckCircle2 size={16} /><span>{task}</span></li>
                          ))}
                        </ul>
                      ) : (
                        <p className="bb-muted-note">{bn ? 'কাজের বিস্তারিত বুকিংয়ে নিশ্চিত করা হবে।' : 'Task checklist will be confirmed during booking.'}</p>
                      )}
                    </div>

                    <div className="sd-task-box is-no">
                      <h3>{bn ? 'অন্তর্ভুক্ত নয়' : 'Not Included'}</h3>
                      {data.excludedTasks.length > 0 ? (
                        <ul className="sd-check-list is-no">
                          {data.excludedTasks.map((task, i) => (
                            <li key={i}><XCircle size={16} /><span>{task}</span></li>
                          ))}
                        </ul>
                      ) : (
                        <p className="bb-muted-note">{bn ? 'কোনো অতিরিক্ত বাদ দেওয়া আইটেম তালিকাভুক্ত নেই।' : 'No exclusions listed separately. Extra parts require your approval.'}</p>
                      )}
                    </div>
                  </div>

                  {data.requirements.length > 0 && (
                    <section className="sd-sub-block">
                      <h3>{bn ? 'কাজের আগে গ্রাহকের প্রস্তুতি' : 'Customer Preparation'}</h3>
                      <ul className="sd-req-list">
                        {data.requirements.map((req, i) => (
                          <li key={i}><FileText size={15} /><span>{req}</span></li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {data.warrantyEligible && (
                    <div className="sd-warranty-box">
                      <ShieldCheck size={20} />
                      <div>
                        <b>{data.warrantyDurationDays ? `${data.warrantyDurationDays}-${bn ? 'দিনের ওয়ারেন্টি' : 'day service warranty'}` : (bn ? 'ওয়ারেন্টি প্রযোজ্য' : 'Warranty covered')}</b>
                        <p>{data.warrantyTerms || (bn ? 'সম্পন্ন বুকিং থেকে নির্ধারিত মেয়াদের মধ্যে দাবি জানানো যাবে।' : 'Claims can be submitted from completed bookings within the active policy window.')}</p>
                      </div>
                    </div>
                  )}

                  {data.availableProviders.length > 0 && (
                    <section className="sd-sub-block">
                      <h3>{bn ? 'উপলব্ধ প্রোভাইডার' : 'Available Providers'}</h3>
                      <div className="sd-pro-list">
                        {data.availableProviders.map((pro) => (
                          <article key={pro.id} className="sd-pro-card">
                            <span className="bb-pro-avatar">
                              {pro.photoUrl ? <img src={cloudinaryUrl(pro.photoUrl, { width: 120, height: 120, crop: 'fill', gravity: 'face' })} alt={pro.displayName} loading="lazy" decoding="async" /> : initialsOf(pro.displayName)}
                            </span>
                            <div>
                              <div className="bb-pro-name-row">
                                <b>{pro.displayName}</b>
                                {pro.verified && <span className="bb-verified-chip"><BadgeCheck size={11} /> Verified</span>}
                              </div>
                              <small>{formatExperience(pro.experienceMonths, lang, pro.yearsOfExperience)} · {pro.completedJobs} {bn ? 'কাজ' : 'jobs'}</small>
                            </div>
                            <Link
                              className="bb-btn bb-btn-outline bb-btn-sm"
                              to={`/providers/${pro.id}`}
                              onMouseEnter={() => prefetchGet(`/providers/${pro.id}/profile`, undefined, 2 * 60_000)}
                              onFocus={() => prefetchGet(`/providers/${pro.id}/profile`, undefined, 2 * 60_000)}
                              onTouchStart={() => prefetchGet(`/providers/${pro.id}/profile`, undefined, 2 * 60_000)}
                            >
                              {bn ? 'প্রোফাইল' : 'View'}
                            </Link>
                          </article>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {tab === 'faq' && (
                <div className="sd-faq-list">
                  {data.faqs.length > 0 ? data.faqs.map((item, i) => (
                    <details key={item.question} open={i === 0}>
                      <summary>
                        <span>{item.question}</span>
                        <ChevronDown size={15} />
                      </summary>
                      <p>{item.answer}</p>
                    </details>
                  )) : (
                    <p className="bb-muted-note">{bn ? 'এই সেবার জন্য এখনো কোনো প্রশ্নোত্তর যোগ করা হয়নি।' : 'No FAQs published yet for this service.'}</p>
                  )}
                </div>
              )}

              {tab === 'reviews' && (
                <div className="sd-review-list">
                  {data.reviews.length > 0 ? data.reviews.map((rev) => (
                    <article key={rev.id} className="sd-review-card">
                      <span className="sd-rev-avatar">{initialsOf(rev.reviewerName)}</span>
                      <div className="sd-rev-content">
                        <div className="sd-rev-top">
                          <b>{rev.reviewerName}</b>
                          <small>{formatDate(rev.createdAt, lang)}</small>
                        </div>
                        <div className="sd-stars-row">
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star key={i} size={13} fill={i < rev.rating ? 'currentColor' : 'none'} />
                          ))}
                        </div>
                        <p>{rev.body}</p>
                      </div>
                    </article>
                  )) : (
                    <div className="bb-empty-card">
                      <Star size={20} />
                      <b>{bn ? 'এখনো কোনো রিভিউ নেই' : 'No customer reviews yet'}</b>
                      <p>{bn ? 'কাজ সম্পন্ন হওয়ার পর গ্রাহকদের রিভিউ এখানে দেখা যাবে।' : 'Verified reviews appear here once bookings are completed.'}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <CustomerFooter lang={lang} siteInfo={meta?.siteInfo} />

      {authMode && <CustomerAuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
