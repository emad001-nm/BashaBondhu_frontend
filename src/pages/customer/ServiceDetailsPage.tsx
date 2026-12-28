import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  BadgeCheck,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileText,
  MapPin,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react'
import { api, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import {
  formatDate,
  formatExperience,
  formatMoney,
  initialsOf,
  resolveCategoryIcon,
  resolveCategoryTone,
  type HomepageMeta,
  type PublicProvider,
} from './homepageData'
import { type SiteLanguage } from './homepageI18n'
import './service-details.css'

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

const METHOD_LABEL: Record<ServiceDetailsData['pricingMethod'], { en: string; bn: string }> = {
  FIXED_PRICE: { en: 'FIXED_PRICE · Fixed rate', bn: 'নির্ধারিত মূল্য' },
  STARTING_FROM: { en: 'STARTING_FROM · Estimate', bn: 'শুরুর মূল্য' },
  QUOTATION_REQUIRED: { en: 'QUOTATION_REQUIRED · Quote', bn: 'কোটেশন প্রয়োজন' },
  INSPECTION_REQUIRED: { en: 'INSPECTION_REQUIRED · Inspection', bn: 'আগে পরিদর্শন' },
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

  const [locationId, setLocationId] = useState(() => params.get('locationId') || localStorage.getItem('bb_division_id') || '')
  const [divisions, setDivisions] = useState<PublicLocation[]>([])
  const [meta, setMeta] = useState<HomepageMeta | null>(null)
  const [data, setData] = useState<ServiceDetailsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)

  useEffect(() => {
    let live = true
    Promise.allSettled([
      api.get<PublicLocation[]>('/locations', { params: { level: 'DIVISION' } }),
      api.get<HomepageMeta>('/public/homepage-meta'),
    ]).then(([divRes, metaRes]) => {
      if (!live) return
      if (divRes.status === 'fulfilled') setDivisions(divRes.value.data)
      if (metaRes.status === 'fulfilled') setMeta(metaRes.value.data)
    })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (!id) return
    let live = true
    setLoading(true)
    setError('')
    api.get<ServiceDetailsData>(`/services/${id}/details`, {
      params: locationId ? { locationId } : undefined,
    })
      .then(({ data: payload }) => {
        if (live) setData(payload)
      })
      .catch(() => {
        if (live) {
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

  const Icon = data ? resolveCategoryIcon(data.categorySlug, data.iconKey) : null
  const tone = data ? resolveCategoryTone(data.categorySlug, data.iconKey) : null

  return (
    <div className={`bb-site${bn ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        divisionId={locationId}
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
          <>
            <nav className="sd-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">{bn ? 'হোম' : 'Home'}</Link>
              <ChevronRight size={13} />
              <Link to="/services">{bn ? 'সব সেবা' : 'Services'}</Link>
              <ChevronRight size={13} />
              <Link to={`/services?category=${encodeURIComponent(data.parentCategorySlug)}`}>{data.parentCategoryName}</Link>
              {data.categorySlug !== data.parentCategorySlug && (
                <>
                  <ChevronRight size={13} />
                  <Link to={`/services?category=${encodeURIComponent(data.parentCategorySlug)}&subcategory=${encodeURIComponent(data.categorySlug)}`}>
                    {data.categoryName}
                  </Link>
                </>
              )}
              <ChevronRight size={13} />
              <b>{data.name}</b>
            </nav>

            <div className="sd-layout">
              <div>
                <div className="sd-hero-media">
                  {data.imageUrl?.startsWith('https://') ? (
                    <img src={data.imageUrl} alt={data.name} />
                  ) : Icon && tone ? (
                    <span className="sd-hero-icon" style={{ background: tone.bg, color: tone.fg }}>
                      <Icon size={40} strokeWidth={1.7} />
                    </span>
                  ) : null}
                </div>

                <div className="sd-title-block">
                  <h1>{data.name}</h1>
                  <div className="sd-title-meta">
                    <span>
                      <Star size={15} className={data.averageRating != null ? 'bb-star-icon' : ''} />
                      {data.averageRating != null
                        ? `${data.averageRating.toFixed(1)} (${data.reviewCount} ${bn ? 'রিভিউ' : 'reviews'})`
                        : (bn ? 'নতুন সেবা' : 'No reviews yet')}
                    </span>
                    {data.estimatedMinutes && (
                      <span><Clock3 size={15} /> ~{data.estimatedMinutes} {bn ? 'মিনিট' : 'minutes'}</span>
                    )}
                    <span><Briefcase size={15} /> {data.bookingCount} {bn ? 'বুকিং' : data.bookingCount === 1 ? 'booking' : 'bookings'}</span>
                  </div>
                  <p className="sd-desc">{data.description}</p>
                </div>

                {(data.includedTasks.length > 0 || data.excludedTasks.length > 0) && (
                  <section className="sd-block">
                    <h2>{bn ? 'কাজের বিবরণ' : 'What is included'}</h2>
                    <div className="sd-tasks-grid">
                      {data.includedTasks.length > 0 && (
                        <div className="sd-task-col is-yes">
                          <h3>{bn ? 'অন্তর্ভুক্ত' : 'Included'}</h3>
                          <ul>
                            {data.includedTasks.map((task, i) => (
                              <li key={i}><Check size={15} /><span>{task}</span></li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {data.excludedTasks.length > 0 && (
                        <div className="sd-task-col is-no">
                          <h3>{bn ? 'অন্তর্ভুক্ত নয়' : 'Not included'}</h3>
                          <ul>
                            {data.excludedTasks.map((task, i) => (
                              <li key={i}><X size={15} /><span>{task}</span></li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {data.requirements.length > 0 && (
                  <section className="sd-block">
                    <h2>{bn ? 'কাজের আগে গ্রাহকের প্রস্তুতি' : 'Required customer preparation'}</h2>
                    <ul className="sd-req-list">
                      {data.requirements.map((req, i) => (
                        <li key={i}><FileText size={15} style={{ color: 'var(--bb-teal)', marginTop: 2, flexShrink: 0 }} /><span>{req}</span></li>
                      ))}
                    </ul>
                  </section>
                )}

                {data.warrantyEligible && (
                  <section className="sd-block">
                    <h2>{bn ? 'ওয়ারেন্টি তথ্য' : 'Warranty information'}</h2>
                    <div className="sd-warranty-box">
                      <ShieldCheck size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <b>{data.warrantyDurationDays ? `${data.warrantyDurationDays}-${bn ? 'দিনের ওয়ারেন্টি' : 'day service warranty'}` : (bn ? 'ওয়ারেন্টি প্রযোজ্য' : 'Warranty covered')}</b>
                        <p>{data.warrantyTerms || (bn ? 'বুকিং সম্পন্ন হওয়ার পর নির্ধারিত সময়সীমার মধ্যে ওয়ারেন্টি দাবি করা যাবে।' : 'Claims can be submitted from completed bookings within the active policy period.')}</p>
                      </div>
                    </div>
                  </section>
                )}

                <section className="sd-block">
                  <h2>{bn ? 'উপলব্ধ এলাকাসমূহ' : 'Available locations'}</h2>
                  {data.availableLocations.length > 0 ? (
                    <div className="sd-loc-pills">
                      {data.availableLocations.map((loc) => (
                        <button
                          key={loc.id}
                          type="button"
                          className={`sd-loc-pill${locationId === loc.id ? ' is-selected' : ''}`}
                          onClick={() => changeLocation(loc.id)}
                        >
                          <MapPin size={13} />
                          {loc.name}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="bb-muted-note">{bn ? 'সক্রিয় সেবার এলাকা কনফিগার করা হচ্ছে।' : 'Active coverage areas are being configured in Service Areas.'}</p>
                  )}
                </section>

                <section className="sd-block">
                  <h2>{bn ? 'উপলব্ধ প্রোভাইডার' : 'Available providers'}</h2>
                  {data.availableProviders.length > 0 ? (
                    <div className="sd-pro-list">
                      {data.availableProviders.map((pro) => (
                        <article key={pro.id} className="sd-pro-card">
                          <div className="sd-pro-top">
                            <span className="bb-pro-avatar">
                              {pro.photoUrl ? <img src={pro.photoUrl} alt={pro.displayName} /> : initialsOf(pro.displayName)}
                            </span>
                            <div>
                              <div className="bb-pro-name-row">
                                <b>{pro.displayName}</b>
                                {pro.verified && <span className="bb-verified-chip"><BadgeCheck size={11} /> Verified</span>}
                              </div>
                              <small>
                                {formatExperience(pro.experienceMonths, lang, pro.yearsOfExperience)} · {pro.completedJobs} {bn ? 'কাজ' : 'jobs'}
                                {pro.averageRating != null ? ` · ★ ${pro.averageRating.toFixed(1)}` : ''}
                              </small>
                            </div>
                          </div>
                          <Link className="bb-btn bb-btn-outline bb-btn-sm" to={`/providers/${pro.id}`}>
                            {bn ? 'প্রোফাইল দেখুন' : 'View Profile'}
                          </Link>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="bb-muted-note">
                      {bn ? 'এই মুহূর্তে কোনো সক্রিয় প্রোভাইডার তালিকাভুক্ত নেই।' : 'No verified providers are currently listed as available for this service.'}
                    </p>
                  )}
                </section>

                <section className="sd-block">
                  <h2>{bn ? 'গ্রাহকের রিভিউ' : 'Customer reviews'}</h2>
                  {data.reviews.length > 0 ? (
                    <div className="sd-review-list">
                      {data.reviews.map((rev) => (
                        <article key={rev.id} className="sd-review-item">
                          <div className="sd-review-head">
                            <b>{rev.reviewerName}</b>
                            <span className="bb-stars"><Star size={12} fill="currentColor" /> {rev.rating}.0</span>
                          </div>
                          <p>{rev.body}</p>
                          <small style={{ color: 'var(--bb-muted)' }}>{formatDate(rev.createdAt, lang)}</small>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="bb-muted-note">{bn ? 'এই সেবায় এখনো কোনো রিভিউ প্রকাশিত হয়নি।' : 'No customer reviews published yet for this service.'}</p>
                  )}
                </section>

                <section className="sd-block">
                  <h2>{bn ? 'সাধারণ প্রশ্নোত্তর' : 'Frequently asked questions'}</h2>
                  <div className="sd-faq-list">
                    {data.faqs.map((item, i) => (
                      <details key={item.question} open={i === 0}>
                        <summary>
                          <span>{item.question}</span>
                          <ChevronDown size={15} />
                        </summary>
                        <p>{item.answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              </div>

              {/* Sticky Booking / Quotation Panel */}
              <aside className="sd-aside" aria-label="Booking summary">
                <div className="sd-price-box">
                  <span className="sd-method-badge">{METHOD_LABEL[data.pricingMethod][lang]}</span>
                  <strong>
                    {data.startingPrice == null
                      ? (bn ? 'কোটেশন প্রয়োজন' : 'Quote on request')
                      : data.pricingMethod === 'FIXED_PRICE'
                        ? `৳${formatMoney(data.startingPrice, lang)}`
                        : `${bn ? '৳' + formatMoney(data.startingPrice, lang) + ' থেকে' : 'From ৳' + formatMoney(data.startingPrice, lang)}`}
                  </strong>
                </div>

                <div className="sd-aside-specs">
                  <div>
                    <span>{bn ? 'ক্যাটাগরি' : 'Category'}</span>
                    <b>{data.categoryName}</b>
                  </div>
                  {data.estimatedMinutes && (
                    <div>
                      <span>{bn ? 'সম্ভাব্য সময়' : 'Duration'}</span>
                      <b>~{data.estimatedMinutes} min</b>
                    </div>
                  )}
                  <div>
                    <span>{bn ? 'ওয়ারেন্টি' : 'Warranty'}</span>
                    <b>{data.warrantyEligible ? (data.warrantyDurationDays ? `${data.warrantyDurationDays} days` : 'Included') : 'None'}</b>
                  </div>
                </div>

                <label className="sd-aside-loc">
                  <span>{bn ? 'সেবার এলাকা নির্বাচন করুন' : 'Select service area'}</span>
                  <select value={locationId} onChange={(e) => changeLocation(e.target.value)}>
                    <option value="">{bn ? 'বিভাগ বেছে নিন' : 'Choose division'}</option>
                    {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </label>

                {!locationId ? (
                  <p className="sd-coverage-note">
                    {bn ? 'বুক বা কোটেশন অনুরোধ করতে একটি সক্রিয় এলাকা বেছে নিন।' : 'Select an active location to enable booking or quotation requests.'}
                  </p>
                ) : data.bookable ? (
                  <p className="sd-coverage-note is-ok">
                    {bn ? 'এই এলাকায় সেবাটি বুকযোগ্য।' : 'This service is active and bookable in your selected area.'}
                  </p>
                ) : (
                  <p className="sd-coverage-note">
                    {bn ? 'নির্বাচিত এলাকায় সেবাটি এখনো চালু নয়।' : `Coverage status: ${data.coverageStatus.replaceAll('_', ' ').toLowerCase()}. Booking is paused here.`}
                  </p>
                )}

                <div className="sd-aside-actions">
                  <button
                    type="button"
                    className="bb-btn bb-btn-primary"
                    disabled={!data.bookable}
                    onClick={() => handleAction('book')}
                  >
                    {bn ? 'এখনই বুক করুন' : 'Book Now'}
                  </button>
                  <button
                    type="button"
                    className="bb-btn bb-btn-outline"
                    disabled={!data.bookable}
                    onClick={() => handleAction('quote')}
                  >
                    {bn ? 'কোটেশন চান' : 'Request Quotation'}
                  </button>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>

      <CustomerFooter lang={lang} siteInfo={meta?.siteInfo} />

      {authMode && <CustomerAuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
