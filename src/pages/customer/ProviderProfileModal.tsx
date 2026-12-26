import { useEffect, useState } from 'react'
import { ArrowRight, BadgeCheck, Briefcase, Calendar, MapPin, ShieldCheck, Star, X } from 'lucide-react'
import { api } from '../../api'
import { formatDate, formatExperience, formatMoney, formatMonthYear, initialsOf, type PublicProvider } from './homepageData'
import type { HomepageCopy } from './homepageI18n'

export default function ProviderProfileModal({
  providerId,
  initialProvider,
  onClose,
  onBookService,
  copy,
  lang,
}: {
  providerId: string
  initialProvider?: PublicProvider
  onClose: () => void
  onBookService: () => void
  copy: HomepageCopy['professionals']
  lang: 'en' | 'bn'
}) {
  const [profile, setProfile] = useState<PublicProvider | null>(initialProvider || null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let live = true
    setLoading(true)
    setError('')
    api
      .get<PublicProvider>(`/providers/${providerId}/public`)
      .then(({ data }) => {
        if (live) setProfile(data)
      })
      .catch(() => {
        if (live && !initialProvider) setError(copy.modalError)
      })
      .finally(() => {
        if (live) setLoading(false)
      })
    return () => {
      live = false
    }
  }, [providerId, initialProvider, copy.modalError])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="bb-modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="bb-profile-modal" role="dialog" aria-modal="true" aria-labelledby="bb-provider-modal-title">
        <button type="button" className="bb-modal-close" aria-label={copy.modalClose} onClick={onClose}>
          <X size={18} />
        </button>

        {error && !profile ? (
          <p className="bb-modal-error" role="alert">{error}</p>
        ) : !profile && loading ? (
          <p className="bb-modal-loading">{copy.modalLoading}</p>
        ) : profile ? (
          <>
            <div className="bb-profile-modal-head">
              <div className="bb-pro-avatar bb-pro-avatar-lg" aria-hidden="true">
                {initialsOf(profile.displayName)}
              </div>
              <div>
                <div className="bb-pro-name-row">
                  <h2 id="bb-provider-modal-title">{profile.displayName}</h2>
                  {profile.verified && (
                    <span className="bb-verified-chip">
                      <BadgeCheck size={14} />
                      {copy.verifiedBadge}
                    </span>
                  )}
                </div>
                <p className="bb-pro-meta-line">
                  <Calendar size={14} />
                  {copy.memberSince(formatMonthYear(profile.joinedAt, lang))} · {formatExperience(profile.experienceMonths, lang)}
                  {profile.startingServicePrice != null && ` · From ৳${formatMoney(profile.startingServicePrice, lang)}`}
                </p>
              </div>
            </div>

            <div className="bb-profile-stats">
              <div>
                <Star size={16} />
                <b>{profile.averageRating == null ? '—' : profile.averageRating.toFixed(1)}</b>
                <small>{profile.reviewCount > 0 ? copy.ratingReviews(profile.averageRating!.toFixed(1), profile.reviewCount) : copy.noReviewsYet}</small>
              </div>
              <div>
                <Briefcase size={16} />
                <b>{profile.completedJobs}</b>
                <small>{copy.jobsCompleted(profile.completedJobs)}</small>
              </div>
              <div>
                <MapPin size={16} />
                <b>{profile.serviceAreas.length || '—'}</b>
                <small>{copy.serviceAreasLabel}</small>
              </div>
            </div>

            <div className="bb-profile-section">
              <h3>{copy.modalAboutTitle}</h3>
              <p className="bb-verified-note">
                <ShieldCheck size={16} />
                <span>{copy.modalVerifiedNote}</span>
              </p>

              {profile.serviceAreas.length > 0 && (
                <div className="bb-profile-tags">
                  <span className="bb-tag-label">{copy.serviceAreasLabel}:</span>
                  {profile.serviceAreas.map((area) => (
                    <span key={area} className="bb-tag">{area}</span>
                  ))}
                </div>
              )}

              {profile.skills.length > 0 && (
                <div className="bb-profile-tags">
                  <span className="bb-tag-label">{copy.skillsLabel}:</span>
                  {profile.skills.map((skill) => (
                    <span key={skill} className="bb-tag bb-tag-soft">{skill}</span>
                  ))}
                </div>
              )}
            </div>

            <div className="bb-profile-section">
              <h3>{copy.modalReviewsTitle}</h3>
              {loading && !profile.recentReviews?.length ? (
                <p className="bb-muted-note">{copy.modalLoading}</p>
              ) : profile.recentReviews && profile.recentReviews.length > 0 ? (
                <div className="bb-profile-reviews">
                  {profile.recentReviews.map((review) => (
                    <article key={review.id} className="bb-mini-review">
                      <div className="bb-mini-review-head">
                        <b>{review.reviewerName}</b>
                        <span className="bb-stars">
                          <Star size={12} fill="currentColor" /> {review.rating}.0
                        </span>
                      </div>
                      <small>{review.serviceName} · {formatDate(review.createdAt, lang)}</small>
                      <p>{review.body}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="bb-muted-note">{copy.modalNoReviews}</p>
              )}
            </div>

            <div className="bb-profile-modal-actions">
              <button type="button" className="bb-btn bb-btn-ghost" onClick={onClose}>
                {copy.modalClose}
              </button>
              <button type="button" className="bb-btn bb-btn-primary" onClick={onBookService}>
                {copy.modalRequestService}
                <ArrowRight size={15} />
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
