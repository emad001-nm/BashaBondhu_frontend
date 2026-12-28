import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Facebook, Heart, House, Linkedin, Mail, Phone, X, Youtube } from 'lucide-react'
import type { SiteInfo } from './homepageData'
import { COPY, type SiteLanguage } from './homepageI18n'

type FooterModal = 'terms' | 'privacy' | 'cancellation' | 'support' | null

export default function CustomerFooter({
  lang,
  siteInfo,
}: {
  lang: SiteLanguage
  siteInfo?: SiteInfo | null
}) {
  const t = COPY[lang]
  const [modal, setModal] = useState<FooterModal>(null)
  const brandName = siteInfo?.platformName || 'BashaBondhu'

  const modalTitle =
    modal === 'terms'
      ? t.footer.terms
      : modal === 'privacy'
        ? t.footer.privacy
        : modal === 'cancellation'
          ? t.footer.cancellation
          : t.footer.contactModalTitle

  const legalContent =
    modal === 'terms'
      ? siteInfo?.termsAndConditions
      : modal === 'privacy'
        ? siteInfo?.privacyPolicy
        : modal === 'cancellation'
          ? siteInfo?.cancellationPolicy
          : null

  return (
    <>
      <footer id="contact" className="bb-footer">
        <div className="bb-container bb-footer-grid">
          <div className="bb-footer-brand-col">
            <Link className="bb-brand bb-brand-light" to="/">
              <span className="bb-brand-mark bb-brand-mark-teal"><House size={19} strokeWidth={2.2} /></span>
              <span className="bb-brand-text">
                <strong>Basha<span>Bondhu</span></strong>
                <small>{t.brandTagline}</small>
              </span>
            </Link>
            {(siteInfo?.contactEmail || siteInfo?.supportPhone) && (
              <div className="bb-footer-contact-inline">
                {siteInfo.contactEmail && (
                  <a href={`mailto:${siteInfo.contactEmail}`}><Mail size={13} /><span>{siteInfo.contactEmail}</span></a>
                )}
                {siteInfo.supportPhone && (
                  <a href={`tel:${siteInfo.supportPhone}`}><Phone size={13} /><span>{siteInfo.supportPhone}</span></a>
                )}
              </div>
            )}
          </div>

          <nav aria-label={t.footer.quickLinks}>
            <h3>{t.footer.quickLinks}</h3>
            <Link to="/">{t.nav.home}</Link>
            <Link to="/services">{t.nav.services}</Link>
            <a href="/#how-it-works">{t.nav.howItWorks}</a>
            <a href="/#why-us">{t.nav.about}</a>
          </nav>

          <nav aria-label={t.footer.supportLinks}>
            <h3>{t.footer.supportLinks}</h3>
            <a href="/#faq">{t.footer.faqs}</a>
            <button type="button" onClick={() => setModal('support')}>{t.nav.contact}</button>
            <button type="button" onClick={() => setModal('support')}>{t.footer.supportCenter}</button>
            <button type="button" onClick={() => setModal('terms')}>{t.footer.terms}</button>
          </nav>

          <div>
            <h3>{t.footer.followUs}</h3>
            <div className="bb-social-row">
              <button
                type="button"
                className="bb-social-btn"
                aria-label="Facebook"
                onClick={() => setModal('support')}
                title="Facebook"
              >
                <Facebook size={16} />
              </button>
              <button
                type="button"
                className="bb-social-btn"
                aria-label="YouTube"
                onClick={() => setModal('support')}
                title="YouTube"
              >
                <Youtube size={16} />
              </button>
              <button
                type="button"
                className="bb-social-btn"
                aria-label="LinkedIn"
                onClick={() => setModal('support')}
                title="LinkedIn"
              >
                <Linkedin size={16} />
              </button>
            </div>
            <div className="bb-footer-policy-links">
              <button type="button" onClick={() => setModal('privacy')}>{t.footer.privacy}</button>
              <span>·</span>
              <button type="button" onClick={() => setModal('cancellation')}>{t.footer.cancellation}</button>
            </div>
          </div>
        </div>

        <div className="bb-container bb-footer-bottom">
          <span>{t.footer.rights(new Date().getFullYear(), brandName)}</span>
          <span className="bb-footer-tagline">
            {t.footer.tagline} <Heart size={13} fill="currentColor" aria-hidden="true" />
          </span>
        </div>
      </footer>

      {modal && (
        <div
          className="bb-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal(null)
          }}
        >
          <div className="bb-legal-modal" role="dialog" aria-modal="true" aria-labelledby="bb-legal-title">
            <div className="bb-legal-modal-head">
              <h2 id="bb-legal-title">{modalTitle}</h2>
              <button type="button" className="bb-icon-btn" aria-label="Close" onClick={() => setModal(null)}>
                <X size={17} />
              </button>
            </div>
            <div className="bb-legal-modal-body">
              {modal === 'support' ? (
                <>
                  <p>{t.footer.contactModalSub}</p>
                  {siteInfo?.contactEmail || siteInfo?.supportPhone ? (
                    <div className="bb-support-modal-list">
                      {siteInfo.contactEmail && (
                        <a href={`mailto:${siteInfo.contactEmail}`} className="bb-support-modal-item">
                          <Mail size={16} />
                          <div>
                            <small>Email</small>
                            <b>{siteInfo.contactEmail}</b>
                          </div>
                        </a>
                      )}
                      {siteInfo.supportPhone && (
                        <a href={`tel:${siteInfo.supportPhone}`} className="bb-support-modal-item">
                          <Phone size={16} />
                          <div>
                            <small>Hotline</small>
                            <b>{siteInfo.supportPhone}</b>
                          </div>
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="bb-muted-note">{t.footer.contactFallback}</p>
                  )}
                  <div className="bb-support-modal-actions">
                    <a href="/#faq" className="bb-btn bb-btn-outline bb-btn-sm" onClick={() => setModal(null)}>
                      {t.footer.faqs}
                    </a>
                    <Link to="/services" className="bb-btn bb-btn-primary bb-btn-sm" onClick={() => setModal(null)}>
                      {t.nav.services}
                    </Link>
                  </div>
                </>
              ) : legalContent?.trim() ? (
                legalContent.split('\n').map((para, i) => <p key={i}>{para}</p>)
              ) : (
                <p className="bb-muted-note">{t.footer.legalEmpty}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
