import { useState } from 'react'
import { Link } from 'react-router-dom'
import { House, Mail, Phone, X } from 'lucide-react'
import type { SiteInfo } from './homepageData'
import { COPY, type SiteLanguage } from './homepageI18n'

type LegalTopic = 'terms' | 'privacy' | 'cancellation' | null

export default function CustomerFooter({
  lang,
  siteInfo,
}: {
  lang: SiteLanguage
  siteInfo?: SiteInfo | null
}) {
  const t = COPY[lang]
  const [legalTopic, setLegalTopic] = useState<LegalTopic>(null)
  const brandName = siteInfo?.platformName || 'BashaBondhu'

  const legalTitle =
    legalTopic === 'terms' ? t.footer.terms : legalTopic === 'privacy' ? t.footer.privacy : t.footer.cancellation
  const legalContent =
    legalTopic === 'terms'
      ? siteInfo?.termsAndConditions
      : legalTopic === 'privacy'
        ? siteInfo?.privacyPolicy
        : siteInfo?.cancellationPolicy

  return (
    <>
      <footer id="contact" className="bb-footer">
        <div className="bb-container bb-footer-grid">
          <div className="bb-footer-brand-col">
            <Link className="bb-brand bb-brand-light" to="/">
              <span className="bb-brand-mark"><House size={18} /></span>
              <span className="bb-brand-text">
                <strong>Basha<span>Bondhu</span></strong>
                <small>{t.brandTagline}</small>
              </span>
            </Link>
            <p>{t.footer.aboutBlurb}</p>
          </div>

          <nav aria-label={t.footer.quickLinks}>
            <h3>{t.footer.quickLinks}</h3>
            <Link to="/">{t.nav.home}</Link>
            <Link to="/services">{t.nav.services}</Link>
            <Link to="/providers">{t.nav.professionals}</Link>
            <a href="/#how-it-works">{t.nav.howItWorks}</a>
            <Link to="/provider">{t.nav.becomeProvider}</Link>
          </nav>

          <nav aria-label={t.footer.supportLinks}>
            <h3>{t.footer.supportLinks}</h3>
            <a href="/#faq">{t.footer.faqs}</a>
            <button type="button" onClick={() => setLegalTopic('terms')}>{t.footer.terms}</button>
            <button type="button" onClick={() => setLegalTopic('privacy')}>{t.footer.privacy}</button>
            <button type="button" onClick={() => setLegalTopic('cancellation')}>{t.footer.cancellation}</button>
          </nav>

          <div>
            <h3>{t.footer.contactTitle}</h3>
            {siteInfo?.contactEmail || siteInfo?.supportPhone ? (
              <div className="bb-contact-items">
                {siteInfo.contactEmail && (
                  <a href={`mailto:${siteInfo.contactEmail}`}><Mail size={14} /><span>{siteInfo.contactEmail}</span></a>
                )}
                {siteInfo.supportPhone && (
                  <a href={`tel:${siteInfo.supportPhone}`}><Phone size={14} /><span>{siteInfo.supportPhone}</span></a>
                )}
              </div>
            ) : (
              <p className="bb-footer-muted">{t.footer.contactFallback}</p>
            )}
          </div>
        </div>

        <div className="bb-container bb-footer-bottom">
          <span>{t.footer.rights(new Date().getFullYear(), brandName)}</span>
          <span>{t.footer.tagline}</span>
        </div>
      </footer>

      {legalTopic && (
        <div
          className="bb-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLegalTopic(null)
          }}
        >
          <div className="bb-legal-modal" role="dialog" aria-modal="true" aria-labelledby="bb-legal-title">
            <div className="bb-legal-modal-head">
              <h2 id="bb-legal-title">{legalTitle}</h2>
              <button type="button" className="bb-icon-btn" aria-label="Close" onClick={() => setLegalTopic(null)}>
                <X size={17} />
              </button>
            </div>
            <div className="bb-legal-modal-body">
              {legalContent?.trim() ? (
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
