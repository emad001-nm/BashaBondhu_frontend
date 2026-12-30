import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  BadgeCheck,
  Briefcase,
  Clock3,
  Lock,
  MapPin,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react'
import { cachedGet, readCachedSync, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import {
  cloudinaryUrl,
  formatDate,
  formatExperience,
  formatMoney,
  formatMonthYear,
  initialsOf,
  type HomepageMeta,
} from './homepageData'
import type { SiteLanguage } from './homepageI18n'
import './provider-profile.css'

type ProfileTab = 'about' | 'portfolio' | 'reviews' | 'areas'

interface ScheduleDay {
  dayOfWeek: string
  startTime: string | null
  endTime: string | null
  active: boolean
}

interface ProviderProfileData {
  id: string
  displayName: string
  photoUrl: string | null
  verified: boolean
  introduction: string | null
  skills: string[]
  yearsOfExperience: number | null
  experienceMonths: number
  joinedAt: string
  serviceCategories: { slug: string; name: string }[]
  serviceAreas: { id: string; name: string; coverageStatus: string }[]
  workingSchedule: ScheduleDay[]
  averageRating: number | null
  reviewCount: number
  ratingBreakdown: Record<string, number>
  completedJobs: number
  startingServicePrice: number | null
  reviews: {
    id: string
    reviewerName: string
    serviceName: string
    rating: number
    body: string
    providerResponse: string | null
    createdAt: string
  }[]
  portfolioImages: { imageUrl: string; caption: string | null }[]
  warrantyItems: { serviceId: string; serviceName: string; durationDays: number; terms: string }[]
  bookingAvailable: boolean
  availabilityStatus: 'AVAILABLE' | 'UNAVAILABLE' | 'PAUSED'
}

const DAY_LABELS: Record<string, { en: string; bn: string }> = {
  SATURDAY: { en: 'Saturday', bn: 'শনিবার' },
  SUNDAY: { en: 'Sunday', bn: 'রবিবার' },
  MONDAY: { en: 'Monday', bn: 'সোমবার' },
  TUESDAY: { en: 'Tuesday', bn: 'মঙ্গলবার' },
  WEDNESDAY: { en: 'Wednesday', bn: 'বুধবার' },
  THURSDAY: { en: 'Thursday', bn: 'বৃহস্পতিবার' },
  FRIDAY: { en: 'Friday', bn: 'শুক্রবার' },
}

function formatTime(t: string | null): string {
  if (!t) return ''
  const [hStr, mStr] = t.split(':')
  const h = Number(hStr)
  const m = mStr || '00'
  if (Number.isNaN(h)) return t
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 || 12
  return `${hour12}:${m} ${suffix}`
}

function todayNameDhaka(): string {
  try {
    return new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'Asia/Dhaka' }).toUpperCase()
  } catch {
    return ''
  }
}

export default function ProviderProfilePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [lang, setLang] = useState<SiteLanguage>(() => (localStorage.getItem('bb_lang') === 'bn' ? 'bn' : 'en'))
  useEffect(() => {
    localStorage.setItem('bb_lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const bn = lang === 'bn'

  const [tab, setTab] = useState<ProfileTab>('about')
  const [contactOpen, setContactOpen] = useState(false)
  const [divisions, setDivisions] = useState<PublicLocation[]>(() => readCachedSync<PublicLocation[]>('/locations', { level: 'DIVISION' }) || [])
  const [meta, setMeta] = useState<HomepageMeta | null>(() => readCachedSync<HomepageMeta>('/public/homepage-meta'))
  const [data, setData] = useState<ProviderProfileData | null>(() => (id ? readCachedSync<ProviderProfileData>(`/providers/${id}/profile`) : null))
  const [loading, setLoading] = useState(() => !(id && readCachedSync<ProviderProfileData>(`/providers/${id}/profile`)))
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)
  const [lightbox, setLightbox] = useState<{ imageUrl: string; caption: string | null } | null>(null)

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
    if (!id) return
    let live = true
    const cached = readCachedSync<ProviderProfileData>(`/providers/${id}/profile`)
    if (cached) {
      setData(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }
    setError('')
    cachedGet<ProviderProfileData>(`/providers/${id}/profile`, undefined, 2 * 60_000)
      .then(({ data: payload }) => { if (live) setData(payload) })
      .catch(() => {
        if (live && !cached) {
          setData(null)
          setError(bn ? 'প্রোভাইডার প্রোফাইল পাওয়া যায়নি।' : 'Provider profile could not be found or is unavailable.')
        }
      })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, bn])

  useEffect(() => {
    if (!lightbox && !contactOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightbox(null)
        setContactOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox, contactOpen])

  const today = useMemo(() => todayNameDhaka(), [])

  function handleBook() {
    if (!data?.bookingAvailable) return
    const firstArea = data.serviceAreas[0]
    if (firstArea) localStorage.setItem('bb_service_location', firstArea.id)
    navigate(`/book${firstArea ? `?locationId=${encodeURIComponent(firstArea.id)}` : ''}`)
  }

  const specialtyLine = data
    ? (data.serviceCategories.length > 0
      ? data.serviceCategories.map((c) => c.name).slice(0, 2).join(' & ') + (bn ? ' বিশেষজ্ঞ' : ' Specialist')
      : formatExperience(data.experienceMonths, lang, data.yearsOfExperience))
    : ''

  return (
    <div className={`bb-site${bn ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        onOpenAuth={(mode) => setAuthMode(mode)}
        announcements={meta?.announcements || []}
      />

      <main className="bb-container pp-main">
        {loading ? (
          <div className="bb-empty-card">{bn ? 'প্রোফাইল লোড হচ্ছে…' : 'Loading provider profile…'}</div>
        ) : error || !data ? (
          <div className="bb-empty-card">
            <b>{error || 'Profile not found'}</b>
            <Link className="bb-btn bb-btn-outline bb-btn-sm" to="/providers">
              {bn ? 'প্রোভাইডার তালিকায় ফিরুন' : 'Back to Find Professionals'}
            </Link>
          </div>
        ) : (
          <div className="pp-shell">
            {/* Top Identity Card */}
            <header className="pp-hero-card">
              <div className="pp-photo-wrap">
                {data.photoUrl ? (
                  <img src={cloudinaryUrl(data.photoUrl, { width: 260, height: 260, crop: 'fill', gravity: 'face' })} alt={data.displayName} decoding="async" />
                ) : (
                  <span>{initialsOf(data.displayName)}</span>
                )}
                {data.verified && (
                  <span className="pp-photo-badge" aria-label="Verified">
                    <BadgeCheck size={17} />
                  </span>
                )}
              </div>

              <div className="pp-identity-info">
                <div className="pp-name-row">
                  <h1>{data.displayName}</h1>
                  {data.verified && (
                    <span className="pp-verified-pill">
                      <BadgeCheck size={13} /> {bn ? 'যাচাইকৃত' : 'Verified Pro'}
                    </span>
                  )}
                </div>
                <p className="pp-specialty">{specialtyLine}</p>

                <div className="pp-meta-line">
                  <span className="pp-rating-inline">
                    <Star size={15} className={data.averageRating != null ? 'bb-star-icon' : ''} />
                    {data.averageRating != null ? (
                      <>
                        <b>{data.averageRating.toFixed(1)}</b>
                        <small>({data.reviewCount} {bn ? 'রিভিউ' : 'reviews'})</small>
                      </>
                    ) : (
                      <small>{bn ? 'নতুন প্রোভাইডার' : 'No reviews yet'}</small>
                    )}
                  </span>
                  <span className="pp-meta-sep">|</span>
                  <span>
                    <Briefcase size={14} />
                    <b>{data.completedJobs}</b> {bn ? 'কাজ' : 'jobs'}
                  </span>
                </div>

                {(data.serviceCategories.length > 0 || data.skills.length > 0) && (
                  <div className="pp-hero-tags">
                    {data.serviceCategories.slice(0, 3).map((cat) => (
                      <Link key={cat.slug} to={`/services?category=${encodeURIComponent(cat.slug)}`}>{cat.name}</Link>
                    ))}
                    {data.skills.slice(0, Math.max(0, 3 - data.serviceCategories.length)).map((sk) => (
                      <span key={sk}>{sk}</span>
                    ))}
                  </div>
                )}

                <small className="pp-exp-line">
                  {formatExperience(data.experienceMonths, lang, data.yearsOfExperience)} ·{' '}
                  {bn ? `যোগদান ${formatMonthYear(data.joinedAt, lang)}` : `Joined ${formatMonthYear(data.joinedAt, lang)}`}
                </small>
              </div>

              <div className="pp-hero-actions">
                <button type="button" className="pp-btn-contact" onClick={() => setContactOpen(true)}>
                  {bn ? 'যোগাযোগ তথ্য' : 'Contact Provider'}
                </button>
                <button
                  type="button"
                  className="pp-btn-book"
                  disabled={!data.bookingAvailable}
                  onClick={handleBook}
                >
                  {bn ? 'বুক করুন' : 'Book Now'}
                </button>
                {data.startingServicePrice != null && (
                  <small className="pp-start-hint">
                    {bn ? `শুরু ৳${formatMoney(data.startingServicePrice, lang)} থেকে` : `Starting from ৳${formatMoney(data.startingServicePrice, lang)}`}
                  </small>
                )}
              </div>
            </header>

            {/* Horizontal Tabs */}
            <nav className="pp-tabs" role="tablist" aria-label="Provider profile tabs">
              <button type="button" role="tab" aria-selected={tab === 'about'} className={tab === 'about' ? 'is-active' : ''} onClick={() => setTab('about')}>
                {bn ? 'পরিচিতি' : 'About'}
              </button>
              <button type="button" role="tab" aria-selected={tab === 'portfolio'} className={tab === 'portfolio' ? 'is-active' : ''} onClick={() => setTab('portfolio')}>
                {bn ? 'পোর্টফোলিও' : 'Portfolio'}
                {data.portfolioImages.length > 0 && <small>{data.portfolioImages.length}</small>}
              </button>
              <button type="button" role="tab" aria-selected={tab === 'reviews'} className={tab === 'reviews' ? 'is-active' : ''} onClick={() => setTab('reviews')}>
                {bn ? 'রিভিউ' : 'Reviews'}
                {data.reviewCount > 0 && <small>{data.reviewCount}</small>}
              </button>
              <button type="button" role="tab" aria-selected={tab === 'areas'} className={tab === 'areas' ? 'is-active' : ''} onClick={() => setTab('areas')}>
                {bn ? 'সেবার এলাকা' : 'Service Areas'}
              </button>
            </nav>

            {/* Tab Content */}
            <div className="pp-tab-body">
              {tab === 'about' && (
                <>
                  <div className="pp-about-split">
                    <section>
                      <h2>{bn ? 'আমার সম্পর্কে' : 'About Me'}</h2>
                      <p className="pp-intro-text">
                        {data.introduction || (bn
                          ? 'এই প্রোভাইডার এখনো বিস্তারিত পরিচিতি যুক্ত করেননি।'
                          : 'Verified home service professional ready to assist with reliable workmanship and transparent pricing.')}
                      </p>

                      {data.skills.length > 0 && (
                        <div className="pp-skill-row">
                          {data.skills.map((s) => (
                            <span key={s} className="bb-tag">{s}</span>
                          ))}
                        </div>
                      )}
                    </section>

                    <aside className="pp-areas-box">
                      <h2>{bn ? 'সেবার এলাকা' : 'Service Areas'}</h2>
                      {data.serviceAreas.length > 0 ? (
                        <p className="pp-areas-inline">
                          <MapPin size={15} />
                          <span>{data.serviceAreas.map((a) => a.name).join(', ')}</span>
                        </p>
                      ) : (
                        <p className="bb-muted-note">{bn ? 'এলাকা এখনো যুক্ত হয়নি।' : 'Service areas being updated.'}</p>
                      )}
                      {data.warrantyItems.length > 0 && (
                        <div className="pp-warranty-mini">
                          <ShieldCheck size={15} />
                          <span>{data.warrantyItems.length} {bn ? 'টি সেবায় ওয়ারেন্টি' : 'warranty-covered services'}</span>
                        </div>
                      )}
                    </aside>
                  </div>

                  {data.portfolioImages.length > 0 && (
                    <section className="pp-about-portfolio">
                      <div className="pp-sub-head-row">
                        <h2>{bn ? 'কাজের নমুনা' : 'Portfolio'}</h2>
                        {data.portfolioImages.length > 3 && (
                          <button type="button" className="sd-clear-btn" onClick={() => setTab('portfolio')}>
                            {bn ? 'সব দেখুন' : 'View all'}
                          </button>
                        )}
                      </div>
                      <div className="pp-portfolio-grid">
                        {data.portfolioImages.slice(0, 3).map((img, i) => (
                          <button
                            key={`${img.imageUrl}-${i}`}
                            type="button"
                            className="pp-portfolio-tile"
                            onClick={() => setLightbox(img)}
                          >
                            <img src={cloudinaryUrl(img.imageUrl, { width: 480, height: 340, crop: 'fill' })} alt={img.caption || `${data.displayName} work ${i + 1}`} loading="lazy" />
                            {img.caption && <span className="pp-portfolio-caption">{img.caption}</span>}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  <div className="pp-privacy-note">
                    <Lock size={15} />
                    <span>
                      {bn
                        ? 'নিরাপত্তার স্বার্থে NID, ব্যক্তিগত নথি, ফোন নম্বর ও অভ্যন্তরীণ যাচাই রেকর্ড কখনো প্রকাশ করা হয় না।'
                        : 'Private documents, NID details, phone numbers, and internal verification records are never displayed publicly.'}
                    </span>
                  </div>
                </>
              )}

              {tab === 'portfolio' && (
                data.portfolioImages.length > 0 ? (
                  <div className="pp-portfolio-grid">
                    {data.portfolioImages.map((img, i) => (
                      <button
                        key={`${img.imageUrl}-${i}`}
                        type="button"
                        className="pp-portfolio-tile"
                        onClick={() => setLightbox(img)}
                      >
                        <img src={cloudinaryUrl(img.imageUrl, { width: 640, height: 460, crop: 'fill' })} alt={img.caption || `${data.displayName} work sample ${i + 1}`} loading="lazy" />
                        {img.caption && <span className="pp-portfolio-caption">{img.caption}</span>}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="bb-empty-card">
                    <b>{bn ? 'এখনো কোনো পোর্টফোলিও ছবি নেই' : 'No portfolio photos uploaded yet'}</b>
                    <p>{bn ? 'কাজের নমুনা ছবি আপলোড হলে এখানে দেখা যাবে।' : 'Completed job highlights will appear here once added.'}</p>
                  </div>
                )
              )}

              {tab === 'reviews' && (
                data.reviewCount > 0 && data.averageRating != null ? (
                  <>
                    <div className="pp-rating-overview">
                      <div className="pp-score-big">
                        <strong>{data.averageRating.toFixed(1)}</strong>
                        <span className="pp-score-stars" aria-label={`${data.averageRating} out of 5`}>
                          {Array.from({ length: 5 }, (_, i) => (
                            <Star key={i} size={14} fill={i < Math.round(data.averageRating!) ? 'currentColor' : 'none'} />
                          ))}
                        </span>
                        <small>{data.reviewCount} {bn ? 'টি রিভিউ' : 'reviews'}</small>
                      </div>
                      <div className="pp-bars">
                        {[5, 4, 3, 2, 1].map((star) => {
                          const count = data.ratingBreakdown?.[String(star)] || 0
                          const pct = data.reviewCount > 0 ? (count / data.reviewCount) * 100 : 0
                          return (
                            <div key={star} className="pp-bar-row">
                              <span>{star}★</span>
                              <div className="pp-bar-track"><div className="pp-bar-fill" style={{ width: `${pct}%` }} /></div>
                              <span>{count}</span>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    <div className="pp-review-list">
                      {data.reviews.map((rev) => (
                        <article key={rev.id} className="pp-review-card">
                          <div className="pp-review-head">
                            <b>{rev.reviewerName}</b>
                            <span className="bb-stars"><Star size={12} fill="currentColor" /> {rev.rating}.0</span>
                          </div>
                          <span className="pp-review-sub">{rev.serviceName} · {formatDate(rev.createdAt, lang)}</span>
                          <p>{rev.body}</p>
                          {rev.providerResponse && (
                            <div className="pp-provider-reply">
                              <small>{bn ? 'প্রোভাইডারের উত্তর' : 'Provider response'}</small>
                              <span>{rev.providerResponse}</span>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="bb-empty-card">
                    <Star size={20} />
                    <b>{bn ? 'এখনো কোনো রিভিউ নেই' : 'No published reviews yet'}</b>
                  </div>
                )
              )}

              {tab === 'areas' && (
                <div className="pp-areas-pane">
                  <section>
                    <h2>{bn ? 'সেবার এলাকা' : 'Service Areas'}</h2>
                    {data.serviceAreas.length > 0 ? (
                      <div className="pp-area-list">
                        {data.serviceAreas.map((area) => (
                          <Link
                            key={area.id}
                            className="pp-area-chip"
                            to={`/providers?locationId=${encodeURIComponent(area.id)}`}
                          >
                            <MapPin size={13} /> {area.name}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="bb-muted-note">{bn ? 'কোনো সক্রিয় এলাকা যুক্ত হয়নি।' : 'No active service areas listed yet.'}</p>
                    )}
                  </section>

                  <section className="pp-schedule-box">
                    <h2><Clock3 size={16} /> {bn ? 'কাজের সময়সূচি' : 'Working Schedule'}</h2>
                    {data.workingSchedule.length > 0 ? (
                      <ul className="pp-schedule">
                        {data.workingSchedule.map((slot) => (
                          <li
                            key={slot.dayOfWeek}
                            className={`${slot.dayOfWeek === today ? 'is-today ' : ''}${!slot.active ? 'is-closed' : ''}`}
                          >
                            <span>{DAY_LABELS[slot.dayOfWeek]?.[lang] || slot.dayOfWeek}</span>
                            <span>
                              {slot.active && slot.startTime && slot.endTime
                                ? `${formatTime(slot.startTime)} – ${formatTime(slot.endTime)}`
                                : (bn ? 'বন্ধ' : 'Closed')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="bb-muted-note">{bn ? 'সময়সূচি এখনো প্রকাশ করা হয়নি।' : 'Schedule not published yet. Confirm timing when booking.'}</p>
                    )}
                  </section>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <CustomerFooter lang={lang} siteInfo={meta?.siteInfo} />

      {contactOpen && data && (
        <div
          className="bb-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setContactOpen(false) }}
        >
          <div className="bb-legal-modal" role="dialog" aria-modal="true" aria-labelledby="pp-contact-title">
            <div className="bb-legal-modal-head">
              <h2 id="pp-contact-title">{bn ? 'বুকিং ও যোগাযোগ তথ্য' : `Connect with ${data.displayName}`}</h2>
              <button type="button" className="bb-icon-btn" aria-label="Close" onClick={() => setContactOpen(false)}>
                <X size={17} />
              </button>
            </div>
            <div className="bb-legal-modal-body">
              <p>
                {bn
                  ? 'নিরাপত্তার জন্য ব্যক্তিগত ফোন নম্বর সরাসরি দেখানো হয় না। বুকিং বা কোটেশন অনুরোধ পাঠালে প্ল্যাটফর্মের মাধ্যমেই যোগাযোগ নিশ্চিত করা হবে।'
                  : 'For safety and privacy, personal phone numbers are protected. Submit a booking or quotation request to connect through BashaBondhu.'}
              </p>
              {data.serviceAreas.length > 0 && (
                <p><b>{bn ? 'এলাকা:' : 'Areas:'}</b> {data.serviceAreas.map((a) => a.name).join(', ')}</p>
              )}
              <div className="bb-support-modal-actions">
                <button type="button" className="bb-btn bb-btn-outline bb-btn-sm" onClick={() => setContactOpen(false)}>
                  {bn ? 'বন্ধ করুন' : 'Close'}
                </button>
                <button
                  type="button"
                  className="bb-btn bb-btn-primary bb-btn-sm"
                  disabled={!data.bookingAvailable}
                  onClick={() => { setContactOpen(false); handleBook() }}
                >
                  {bn ? 'বুকিং / কোটেশন পাঠান' : 'Book or Request Quote'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {lightbox && (
        <div
          className="bb-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setLightbox(null) }}
        >
          <div className="pp-lightbox" role="dialog" aria-modal="true" aria-label="Portfolio image preview">
            <button type="button" className="bb-modal-close" aria-label="Close preview" onClick={() => setLightbox(null)}>
              <X size={18} />
            </button>
            <img src={cloudinaryUrl(lightbox.imageUrl, { width: 1200, crop: 'limit' })} alt={lightbox.caption || 'Portfolio preview'} decoding="async" />
            {lightbox.caption && <p>{lightbox.caption}</p>}
          </div>
        </div>
      )}

      {authMode && <CustomerAuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
