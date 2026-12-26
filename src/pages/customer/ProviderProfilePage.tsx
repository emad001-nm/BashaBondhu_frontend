import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  BadgeCheck,
  Briefcase,
  Calendar,
  ChevronRight,
  Clock3,
  Lock,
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
  formatMonthYear,
  initialsOf,
  type HomepageMeta,
} from './homepageData'
import type { SiteLanguage } from './homepageI18n'
import './provider-profile.css'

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

  const [divisions, setDivisions] = useState<PublicLocation[]>([])
  const [meta, setMeta] = useState<HomepageMeta | null>(null)
  const [data, setData] = useState<ProviderProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)
  const [lightbox, setLightbox] = useState<{ imageUrl: string; caption: string | null } | null>(null)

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
    api.get<ProviderProfileData>(`/providers/${id}/profile`)
      .then(({ data: payload }) => { if (live) setData(payload) })
      .catch(() => {
        if (live) {
          setData(null)
          setError(bn ? 'প্রোভাইডার প্রোফাইল পাওয়া যায়নি।' : 'Provider profile could not be found or is unavailable.')
        }
      })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [id, bn])

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightbox(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  const today = useMemo(() => todayNameDhaka(), [])

  const statusMeta = useMemo(() => {
    if (!data) return null
    if (data.bookingAvailable) {
      return { cls: 'is-available', label: bn ? 'বুকিংয়ের জন্য উপলব্ধ' : 'Available for booking' }
    }
    if (data.availabilityStatus === 'PAUSED') {
      return { cls: 'is-paused', label: bn ? 'সাময়িকভাবে বিরতিতে' : 'Paused accepting bookings' }
    }
    return { cls: 'is-unavailable', label: bn ? 'বর্তমানে অনুপলব্ধ' : 'Not currently available' }
  }, [data, bn])

  function handleBook() {
    if (!data?.bookingAvailable) return
    const firstArea = data.serviceAreas[0]
    if (firstArea) localStorage.setItem('bb_service_location', firstArea.id)
    navigate(`/book${firstArea ? `?locationId=${encodeURIComponent(firstArea.id)}` : ''}`)
  }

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
          <>
            <nav className="pp-breadcrumb" aria-label="Breadcrumb">
              <Link to="/">{bn ? 'হোম' : 'Home'}</Link>
              <ChevronRight size={13} />
              <Link to="/providers">{bn ? 'দক্ষ টেকনিশিয়ান' : 'Find Professionals'}</Link>
              <ChevronRight size={13} />
              <b>{data.displayName}</b>
            </nav>

            {/* Profile Identity Hero */}
            <header className="pp-hero">
              <div className="pp-identity">
                <div className="pp-photo-wrap">
                  {data.photoUrl ? (
                    <img src={data.photoUrl} alt={data.displayName} />
                  ) : (
                    <span>{initialsOf(data.displayName)}</span>
                  )}
                </div>

                <div>
                  <div className="pp-name-row">
                    <h1>{data.displayName}</h1>
                    {data.verified && (
                      <span className="bb-verified-chip">
                        <BadgeCheck size={14} /> {bn ? 'যাচাইকৃত প্রোভাইডার' : 'Verified'}
                      </span>
                    )}
                  </div>
                  <div className="pp-meta-line">
                    <span>
                      <Star size={15} className={data.averageRating != null ? 'bb-star-icon' : ''} />
                      {data.averageRating != null
                        ? `${data.averageRating.toFixed(1)} (${data.reviewCount} ${bn ? 'রিভিউ' : data.reviewCount === 1 ? 'review' : 'reviews'})`
                        : (bn ? 'এখনো রিভিউ নেই' : 'No reviews yet')}
                    </span>
                    <span>
                      <Briefcase size={15} />
                      {data.completedJobs} {bn ? 'কাজ সম্পন্ন' : data.completedJobs === 1 ? 'job completed' : 'jobs completed'}
                    </span>
                    <span>
                      <Calendar size={15} />
                      {formatExperience(data.experienceMonths, lang, data.yearsOfExperience)}
                    </span>
                    <span>
                      {bn ? `যোগদান ${formatMonthYear(data.joinedAt, lang)}` : `Joined ${formatMonthYear(data.joinedAt, lang)}`}
                    </span>
                  </div>
                </div>
              </div>

              {statusMeta && (
                <span className={`pp-status-chip ${statusMeta.cls}`}>
                  <i /> {statusMeta.label}
                </span>
              )}
            </header>

            <div className="pp-layout">
              {/* Main Content Column */}
              <div>
                <section className="pp-section">
                  <h2>{bn ? 'পরিচিতি' : 'About'}</h2>
                  {data.introduction ? (
                    <p className="pp-intro-text">{data.introduction}</p>
                  ) : (
                    <p className="bb-muted-note">
                      {bn ? 'এই প্রোভাইডার এখনো বিস্তারিত পরিচিতি যুক্ত করেননি।' : 'This professional has not added an introduction yet.'}
                    </p>
                  )}
                </section>

                <section className="pp-section">
                  <h2>{bn ? 'সেবার ক্যাটাগরি ও দক্ষতা' : 'Categories & skills'}</h2>
                  {data.serviceCategories.length > 0 && (
                    <div className="pp-tag-group">
                      {data.serviceCategories.map((cat) => (
                        <Link
                          key={cat.slug}
                          className="pp-cat-link"
                          to={`/services?category=${encodeURIComponent(cat.slug)}`}
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  {data.skills.length > 0 ? (
                    <>
                      <h3 className="pp-subhead">{bn ? 'দক্ষতা' : 'Skills'}</h3>
                      <div className="pp-tag-group">
                        {data.skills.map((skill) => (
                          <span key={skill} className="bb-tag">{skill}</span>
                        ))}
                      </div>
                    </>
                  ) : data.serviceCategories.length === 0 ? (
                    <p className="bb-muted-note">{bn ? 'দক্ষতা ও ক্যাটাগরি এখনো যুক্ত হয়নি।' : 'No skills or service categories listed yet.'}</p>
                  ) : null}
                </section>

                <section className="pp-section">
                  <h2>{bn ? 'কাজের ছবি (পোর্টফোলিও)' : 'Portfolio'}</h2>
                  {data.portfolioImages.length > 0 ? (
                    <div className="pp-portfolio-grid">
                      {data.portfolioImages.map((img, i) => (
                        <button
                          key={`${img.imageUrl}-${i}`}
                          type="button"
                          className="pp-portfolio-tile"
                          onClick={() => setLightbox(img)}
                        >
                          <img src={img.imageUrl} alt={img.caption || `${data.displayName} work sample ${i + 1}`} loading="lazy" />
                          {img.caption && <span className="pp-portfolio-caption">{img.caption}</span>}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="bb-muted-note">
                      {bn ? 'এখনো কোনো পোর্টফোলিও ছবি আপলোড করা হয়নি।' : 'No portfolio photos uploaded yet.'}
                    </p>
                  )}
                </section>

                <section className="pp-section">
                  <h2>{bn ? 'গ্রাহকের রিভিউ' : 'Customer reviews'}</h2>
                  {data.reviewCount > 0 && data.averageRating != null ? (
                    <>
                      <div className="pp-rating-overview">
                        <div className="pp-score-big">
                          <strong>{data.averageRating.toFixed(1)}</strong>
                          <span className="pp-score-stars" aria-label={`${data.averageRating} out of 5`}>
                            {Array.from({ length: 5 }, (_, i) => (
                              <Star key={i} size={14} fill={i < Math.round(data.averageRating!) ? 'currentColor' : 'none'} />
                            ))}
                          </span>
                          <small>{data.reviewCount} {bn ? 'টি রিভিউ' : data.reviewCount === 1 ? 'review' : 'reviews'}</small>
                        </div>
                        <div className="pp-bars">
                          {[5, 4, 3, 2, 1].map((star) => {
                            const count = data.ratingBreakdown?.[String(star)] || 0
                            const pct = data.reviewCount > 0 ? (count / data.reviewCount) * 100 : 0
                            return (
                              <div key={star} className="pp-bar-row">
                                <span>{star}★</span>
                                <div className="pp-bar-track">
                                  <div className="pp-bar-fill" style={{ width: `${pct}%` }} />
                                </div>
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
                            <span className="pp-review-sub">
                              {rev.serviceName} · {formatDate(rev.createdAt, lang)}
                            </span>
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
                    <p className="bb-muted-note">
                      {bn ? 'এই প্রোভাইডারের এখনো কোনো প্রকাশিত রিভিউ নেই।' : 'No customer reviews published yet for this provider.'}
                    </p>
                  )}
                </section>

                <section className="pp-section">
                  <h2>{bn ? 'ওয়ারেন্টি তথ্য' : 'Warranty information'}</h2>
                  {data.warrantyItems.length > 0 ? (
                    <div className="pp-warranty-list">
                      {data.warrantyItems.map((w) => (
                        <div key={w.serviceId} className="pp-warranty-item">
                          <ShieldCheck size={19} style={{ flexShrink: 0, marginTop: 2 }} />
                          <div>
                            <b>{w.serviceName} · {w.durationDays}-{bn ? 'দিনের ওয়ারেন্টি' : 'day warranty'}</b>
                            <p>{w.terms}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="bb-muted-note">
                      {bn
                        ? 'নির্দিষ্ট সেবার ওয়ারেন্টি শর্ত প্রতিটি সার্ভিস পেজে দেখানো হয়।'
                        : 'Service-specific warranty policies are shown directly on eligible service pages before booking.'}
                    </p>
                  )}
                </section>
              </div>

              {/* Sticky Sidebar */}
              <aside className="pp-aside" aria-label="Booking availability and schedule">
                <div className="pp-aside-card is-primary">
                  <h3>{bn ? 'বুকিং অবস্থা' : 'Booking availability'}</h3>
                  <div className="pp-price-row">
                    <span>{bn ? 'শুরুর মূল্য' : 'Starting from'}</span>
                    <strong>
                      {data.startingServicePrice != null
                        ? `৳${formatMoney(data.startingServicePrice, lang)}`
                        : (bn ? 'কোটেশন' : 'Quote')}
                    </strong>
                  </div>
                  <div className="pp-aside-actions">
                    <button
                      type="button"
                      className="bb-btn bb-btn-primary"
                      disabled={!data.bookingAvailable}
                      onClick={handleBook}
                    >
                      {bn ? 'সেবা বুক করুন' : 'Book a Service'}
                    </button>
                    <Link className="bb-btn bb-btn-outline" to="/services">
                      {bn ? 'সব সেবা দেখুন' : 'Browse Services'}
                    </Link>
                  </div>
                </div>

                <div className="pp-aside-card">
                  <h3><Clock3 size={14} style={{ verticalAlign: -2, marginRight: 5 }} />{bn ? 'কাজের সময়সূচি' : 'Working schedule'}</h3>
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
                    <p className="bb-muted-note">
                      {bn ? 'কাজের সময়সূচি এখনো সেট করা হয়নি।' : 'Schedule not published yet. Confirm timing when booking.'}
                    </p>
                  )}
                </div>

                <div className="pp-aside-card">
                  <h3>{bn ? 'সেবার এলাকা' : 'Service areas'}</h3>
                  {data.serviceAreas.length > 0 ? (
                    <div className="pp-area-list">
                      {data.serviceAreas.map((area) => (
                        <Link
                          key={area.id}
                          className="pp-area-chip"
                          to={`/providers?locationId=${encodeURIComponent(area.id)}`}
                        >
                          <MapPin size={12} /> {area.name}
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="bb-muted-note">{bn ? 'কোনো সক্রিয় এলাকা যুক্ত হয়নি।' : 'No active service areas listed yet.'}</p>
                  )}
                </div>

                <div className="pp-privacy-note">
                  <Lock size={15} />
                  <span>
                    {bn
                      ? 'নিরাপত্তার স্বার্থে NID, ব্যক্তিগত নথি, ফোন নম্বর ও অভ্যন্তরীণ যাচাই রেকর্ড কখনো প্রকাশ করা হয় না।'
                      : 'Private documents, NID details, phone numbers, and internal verification records are never displayed publicly.'}
                  </span>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>

      <CustomerFooter lang={lang} siteInfo={meta?.siteInfo} />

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
            <img src={lightbox.imageUrl} alt={lightbox.caption || 'Portfolio preview'} />
            {lightbox.caption && <p>{lightbox.caption}</p>}
          </div>
        </div>
      )}

      {authMode && <CustomerAuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
