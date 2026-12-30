import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  ImagePlus,
  MapPin,
  Wrench,
  X,
} from 'lucide-react'
import { api, cachedGet, messageForError, readCachedSync, type AdminBooking, type Page, type PublicLocation } from '../../api'
import CustomerAuthModal from './CustomerAuthModal'
import CustomerHeader from './CustomerHeader'
import CustomerFooter from './CustomerFooter'
import bookingBannerImg from '../../assets/booking-banner.webp'
import { cloudinaryUrl, formatMoney, resolveCategoryIcon, type HomepageMeta } from './homepageData'
import type { SiteLanguage } from './homepageI18n'
import './booking-page.css'

type AddressLabel = 'HOME' | 'OFFICE' | 'OTHER'
type BookingMethod = 'INSTANT_BOOKING' | 'REQUEST_QUOTATION'

interface ServiceOption {
  id: string
  categorySlug: string
  imageUrl?: string | null
  name: string
  description: string
  pricingMethod: 'FIXED_PRICE' | 'STARTING_FROM' | 'QUOTATION_REQUIRED' | 'INSPECTION_REQUIRED'
  startingPrice: number | null
  estimatedMinutes: number | null
  warrantyEligible: boolean
  warrantyDurationDays: number | null
}

interface SavedAddress {
  id: string
  label: AddressLabel
  divisionId: string | null
  districtId: string | null
  upazilaId: string | null
  unionId: string | null
  areaId: string | null
  locationId: string
  houseNumber: string | null
  roadNumber: string | null
  postalCode: string | null
  directions: string | null
  formattedAddress: string
}

const TIME_SLOTS = [
  { label: '09:00 AM', hour: 9 },
  { label: '11:00 AM', hour: 11 },
  { label: '02:00 PM', hour: 14 },
  { label: '04:00 PM', hour: 16 },
  { label: '06:00 PM', hour: 18 },
]

function tomorrowDate(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

function toIsoFromDateAndHour(dateStr: string, hour: number): string {
  const hh = String(hour).padStart(2, '0')
  return new Date(`${dateStr}T${hh}:00:00+06:00`).toISOString()
}

const STEP_LABELS = {
  en: [
    'Select Service',
    'Describe Problem',
    'Select Address',
    'Select Schedule',
    'Method',
    'Review',
    'Confirm',
  ],
  bn: [
    'সেবা',
    'সমস্যা',
    'ঠিকানা',
    'সময়',
    'পদ্ধতি',
    'যাচাই',
    'নিশ্চিত',
  ],
}

export default function BookingPage() {
  const [params] = useSearchParams()
  const [lang, setLang] = useState<SiteLanguage>(() => (localStorage.getItem('bb_lang') === 'bn' ? 'bn' : 'en'))
  useEffect(() => {
    localStorage.setItem('bb_lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  const bn = lang === 'bn'

  const token = Boolean(sessionStorage.getItem('bb_access_token'))
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)
  const [step, setStep] = useState(1)
  const [meta, setMeta] = useState<HomepageMeta | null>(() => readCachedSync<HomepageMeta>('/public/homepage-meta'))
  const [services, setServices] = useState<ServiceOption[]>(() => readCachedSync<Page<ServiceOption>>('/services/catalog', { size: 100, sort: 'POPULARITY' })?.content || [])
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([])

  // Step 1: Service
  const [serviceId, setServiceId] = useState(() => params.get('serviceId') || '')

  // Step 2: Problem
  const [problemTitle, setProblemTitle] = useState('')
  const [problemDescription, setProblemDescription] = useState('')
  const [specialInstructions, setSpecialInstructions] = useState('')
  const [imagePreviews, setImagePreviews] = useState<{ name: string; url: string }[]>([])

  // Step 3: Address
  const [divisions, setDivisions] = useState<PublicLocation[]>([])
  const [districts, setDistricts] = useState<PublicLocation[]>([])
  const [upazilas, setUpazilas] = useState<PublicLocation[]>([])
  const [unions, setUnions] = useState<PublicLocation[]>([])
  const [areas, setAreas] = useState<PublicLocation[]>([])
  const [divisionId, setDivisionId] = useState(() => params.get('locationId') || localStorage.getItem('bb_division_id') || '')
  const [districtId, setDistrictId] = useState('')
  const [upazilaId, setUpazilaId] = useState('')
  const [unionId, setUnionId] = useState('')
  const [areaId, setAreaId] = useState('')
  const [houseNumber, setHouseNumber] = useState('')
  const [roadNumber, setRoadNumber] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [directions, setDirections] = useState('')
  const [addressLabel, setAddressLabel] = useState<AddressLabel>('HOME')
  const [saveAddress, setSaveAddress] = useState(false)
  const [selectedSavedId, setSelectedSavedId] = useState('')

  // Step 4: Schedule
  const [visitDate, setVisitDate] = useState(() => tomorrowDate())
  const [slotHour, setSlotHour] = useState(11)
  const [altSlotHour, setAltSlotHour] = useState<number | null>(null)
  const [urgent, setUrgent] = useState(false)

  // Step 5: Method
  const [method, setMethod] = useState<BookingMethod>(() =>
    params.get('mode') === 'quote' ? 'REQUEST_QUOTATION' : 'INSTANT_BOOKING',
  )

  // Step 6 & 7: Terms & Confirmation
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [createdBooking, setCreatedBooking] = useState<AdminBooking | null>(null)

  useEffect(() => {
    let live = true
    Promise.allSettled([
      cachedGet<Page<ServiceOption>>('/services/catalog', { size: 100, sort: 'POPULARITY' }, 2 * 60_000),
      cachedGet<PublicLocation[]>('/locations', { level: 'DIVISION' }, 10 * 60_000),
      cachedGet<HomepageMeta>('/public/homepage-meta', undefined, 2 * 60_000),
    ]).then(([svcRes, divRes, metaRes]) => {
      if (!live) return
      if (svcRes.status === 'fulfilled') setServices(svcRes.value.data.content)
      if (divRes.status === 'fulfilled') setDivisions(divRes.value.data)
      if (metaRes.status === 'fulfilled') setMeta(metaRes.value.data)
    })
    return () => { live = false }
  }, [])

  useEffect(() => {
    if (!token) return
    let live = true
    api.get<SavedAddress[]>('/customer/addresses')
      .then(({ data }) => { if (live) setSavedAddresses(data) })
      .catch(() => {})
    return () => { live = false }
  }, [token])

  useEffect(() => {
    let live = true
    setDistricts([]); setDistrictId(''); setUpazilas([]); setUpazilaId(''); setUnions([]); setUnionId(''); setAreas([]); setAreaId('')
    if (!divisionId) return
    cachedGet<PublicLocation[]>('/locations', { level: 'DISTRICT', parentId: divisionId }, 10 * 60_000)
      .then(({ data }) => { if (live) setDistricts(data) })
      .catch(() => {})
    return () => { live = false }
  }, [divisionId])

  useEffect(() => {
    let live = true
    setUpazilas([]); setUpazilaId(''); setAreas([]); setAreaId('')
    if (!districtId) return
    cachedGet<PublicLocation[]>('/locations', { level: 'UPAZILA_THANA', parentId: districtId }, 10 * 60_000)
      .then(({ data }) => { if (live) setUpazilas(data) })
      .catch(() => {})
    return () => { live = false }
  }, [districtId])

  useEffect(() => {
    let live = true
    setUnions([]); setUnionId(''); setAreas([]); setAreaId('')
    if (!upazilaId) return
    cachedGet<PublicLocation[]>('/locations', { level: 'UNION_WARD', parentId: upazilaId }, 10 * 60_000)
      .then(({ data }) => { if (live) setUnions(data) })
      .catch(() => {})
    return () => { live = false }
  }, [upazilaId])

  useEffect(() => {
    let live = true
    setAreas([]); setAreaId('')
    if (!unionId) return
    cachedGet<PublicLocation[]>('/locations', { level: 'AREA_LOCALITY', parentId: unionId }, 10 * 60_000)
      .then(({ data }) => { if (live) setAreas(data) })
      .catch(() => {})
    return () => { live = false }
  }, [unionId])

  const selectedService = useMemo(
    () => services.find((s) => s.id === serviceId) || null,
    [services, serviceId],
  )

  const requiresQuote = selectedService
    ? selectedService.pricingMethod === 'QUOTATION_REQUIRED' || selectedService.pricingMethod === 'INSPECTION_REQUIRED'
    : false

  useEffect(() => {
    if (requiresQuote && method === 'INSTANT_BOOKING') setMethod('REQUEST_QUOTATION')
  }, [requiresQuote, method])

  const effectiveLocationId = areaId || unionId || upazilaId || districtId || divisionId || ''

  const formattedAddress = useMemo(() => {
    const parts = [
      houseNumber.trim(),
      roadNumber.trim(),
      areas.find((a) => a.id === areaId)?.name,
      unions.find((u) => u.id === unionId)?.name,
      upazilas.find((u) => u.id === upazilaId)?.name,
      districts.find((d) => d.id === districtId)?.name,
      divisions.find((d) => d.id === divisionId)?.name,
      postalCode.trim(),
      directions.trim(),
    ].filter(Boolean)
    return parts.join(', ')
  }, [houseNumber, roadNumber, areas, areaId, unions, unionId, upazilas, upazilaId, districts, districtId, divisions, divisionId, postalCode, directions])

  const activeAddressText = useMemo(() => {
    if (selectedSavedId) {
      return savedAddresses.find((a) => a.id === selectedSavedId)?.formattedAddress || ''
    }
    return formattedAddress
  }, [selectedSavedId, savedAddresses, formattedAddress])

  function applySavedAddress(addr: SavedAddress) {
    setSelectedSavedId(addr.id)
    setAddressLabel(addr.label)
    if (addr.divisionId) setDivisionId(addr.divisionId)
    setError('')
  }

  function onPickImages(files: FileList | null) {
    if (!files) return
    const next = [...imagePreviews]
    for (const file of Array.from(files).slice(0, 4 - next.length)) {
      if (!file.type.startsWith('image/')) continue
      next.push({ name: file.name, url: URL.createObjectURL(file) })
    }
    setImagePreviews(next)
  }

  function validateStep(current: number): string {
    if (current === 1 && !selectedService) return bn ? 'অনুগ্রহ করে একটি সেবা বেছে নিন।' : 'Select a service to continue.'
    if (current === 2 && !problemTitle.trim()) return bn ? 'সমস্যার সংক্ষিপ্ত শিরোনাম লিখুন।' : 'Enter a short title for the problem.'
    if (current === 3) {
      const loc = selectedSavedId ? savedAddresses.find((a) => a.id === selectedSavedId)?.locationId : effectiveLocationId
      if (!loc) return bn ? 'অন্তত বিভাগ নির্বাচন করুন।' : 'Select at least a division for service coverage.'
      if (activeAddressText.trim().length < 5) return bn ? 'বাড়ি বা রোড নম্বরসহ পূর্ণ ঠিকানা লিখুন।' : 'Enter a complete address (house, road, or area).'
    }
    if (current === 4 && !visitDate) return bn ? 'পছন্দের তারিখ বেছে নিন।' : 'Pick a preferred visit date.'
    if (current === 6 && !termsAccepted) return bn ? 'শর্তাবলীতে সম্মতি দিন।' : 'Accept the terms and conditions before confirming.'
    return ''
  }

  function goNext() {
    const msg = validateStep(step)
    if (msg) { setError(msg); return }
    setError('')
    setStep((s) => Math.min(6, s + 1))
  }

  async function submitBooking() {
    const msg = validateStep(6)
    if (msg) { setError(msg); return }
    if (!token) { setAuthMode('login'); return }
    if (!selectedService) return

    const saved = selectedSavedId ? savedAddresses.find((a) => a.id === selectedSavedId) : null
    const targetLocationId = saved?.locationId || effectiveLocationId
    const finalAddress = saved?.formattedAddress || formattedAddress

    setSubmitting(true)
    setError('')
    try {
      if (!saved && saveAddress) {
        api.post('/customer/addresses', {
          label: addressLabel,
          divisionId: divisionId || null,
          districtId: districtId || null,
          upazilaId: upazilaId || null,
          unionId: unionId || null,
          areaId: areaId || null,
          locationId: targetLocationId,
          houseNumber: houseNumber || null,
          roadNumber: roadNumber || null,
          postalCode: postalCode || null,
          directions: directions || null,
          formattedAddress: finalAddress,
        }).catch(() => {})
      }

      const scheduledAt = toIsoFromDateAndHour(visitDate, slotHour)
      const alternativeScheduledAt = altSlotHour != null ? toIsoFromDateAndHour(visitDate, altSlotHour) : null

      const { data } = await api.post<AdminBooking>('/bookings', {
        serviceId: selectedService.id,
        locationId: targetLocationId,
        serviceAddress: finalAddress,
        scheduledAt,
        alternativeScheduledAt,
        bookingMethod: method,
        addressLabel,
        problemTitle: problemTitle.trim(),
        problemDescription: problemDescription.trim() || null,
        specialInstructions: specialInstructions.trim() || null,
        urgent,
      })
      setCreatedBooking(data)
      setStep(7)
    } catch (failure) {
      setError(messageForError(failure))
    } finally {
      setSubmitting(false)
    }
  }

  const slotLabel = TIME_SLOTS.find((s) => s.hour === slotHour)?.label || `${slotHour}:00`
  const estimatedPrice = requiresQuote ? null : selectedService?.startingPrice ?? null
  const SelectedIcon = selectedService ? resolveCategoryIcon(selectedService.categorySlug) : Wrench

  return (
    <div className={`bb-site${bn ? ' is-bn' : ''}`}>
      <CustomerHeader
        lang={lang}
        onToggleLang={() => setLang((c) => (c === 'en' ? 'bn' : 'en'))}
        divisions={divisions}
        divisionId={divisionId}
        onChangeDivision={(id) => { setDivisionId(id); setSelectedSavedId('') }}
        onOpenAuth={(m) => setAuthMode(m)}
        announcements={meta?.announcements || []}
      />

      <main>
        {/* 1. Deep Navy "Book Your Service" Hero Banner */}
        <section className="bk-hero">
          <div className="bk-hero-bg" aria-hidden="true">
            <img src={bookingBannerImg} alt="" decoding="async" />
            <div className="bk-hero-scrim" />
          </div>
          <div className="bb-container bk-hero-inner">
            <h1>{bn ? 'আপনার সেবা বুক করুন' : 'Book Your Service'}</h1>
            <p>{bn ? 'সহজ কয়েকটি ধাপ অনুসরণ করে দ্রুত সেবা বুক করুন' : 'Follow the steps to book your service easily'}</p>
          </div>
        </section>

        <section className="bb-container bk-main">
          <div className="bk-wizard-shell">
            {/* 2. Connected Numbered Circle Stepper */}
            <ol className="bk-circle-stepper" aria-label="Booking steps">
              {STEP_LABELS[lang].map((label, idx) => {
                const num = idx + 1
                const isDone = num < step || step === 7
                const isActive = num === step && step < 7
                return (
                  <li key={label} className={`bk-c-item${isDone ? ' is-done' : ''}${isActive ? ' is-active' : ''}`}>
                    <button
                      type="button"
                      className="bk-c-btn"
                      disabled={step === 7 || num > step}
                      onClick={() => { if (num < step) { setError(''); setStep(num) } }}
                    >
                      <span className="bk-c-circle">
                        {isDone && num < step ? <Check size={14} strokeWidth={3} /> : num}
                      </span>
                      <span className="bk-c-label">{label}</span>
                    </button>
                  </li>
                )
              })}
            </ol>

            {step === 7 && createdBooking ? (
              <section className="bk-confirm-box" aria-live="polite">
                <span className="bk-confirm-icon"><Check size={28} strokeWidth={2.5} /></span>
                <h2>{bn ? 'বুকিং অনুরোধ সফল হয়েছে' : 'Booking Request Received'}</h2>
                <p className="bb-muted-note">
                  {bn
                    ? 'আপনার রেফারেন্স নম্বর সংরক্ষণ করুন। ইন-অ্যাপ নোটিফিকেশন কিউ করা হয়েছে।'
                    : 'Keep this reference for tracking. An in-app notification has been queued for your account.'}
                </p>
                <div className="bk-ref-pill">{createdBooking.bookingReference}</div>
                <div className="bk-review-table" style={{ textAlign: 'left' }}>
                  <div className="bk-review-row"><span>{bn ? 'সেবা' : 'Service'}</span><b>{createdBooking.serviceName || selectedService?.name}</b></div>
                  <div className="bk-review-row"><span>{bn ? 'ঠিকানা' : 'Address'}</span><b>{createdBooking.serviceAddress}</b></div>
                  <div className="bk-review-row"><span>{bn ? 'সময়' : 'Schedule'}</span><b>{visitDate} · {slotLabel}</b></div>
                  <div className="bk-review-row"><span>{bn ? 'অবস্থা' : 'Status'}</span><b>{createdBooking.status}</b></div>
                </div>
                <div className="bk-confirm-actions">
                  <Link className="bb-btn bb-btn-primary" to="/customer/bookings">
                    {bn ? 'আমার বুকিং দেখুন' : 'View My Bookings'}
                  </Link>
                  <Link className="bb-btn bb-btn-outline" to="/services">
                    {bn ? 'অন্য সেবা দেখুন' : 'Browse More Services'}
                  </Link>
                </div>
              </section>
            ) : (
              <div className="bk-card">
                {error && <p className="bb-inline-notice" role="alert">{error}</p>}

                {/* Step 1: Select Service — Reference Split Card */}
                {step === 1 && (
                  <div className="bk-step-split">
                    <div>
                      <h2>{bn ? 'নির্বাচিত সেবা' : 'Selected Service'}</h2>
                      <div className="bk-selected-preview">
                        <div className="bk-preview-thumb">
                          {selectedService?.imageUrl?.startsWith('https://') ? (
                            <img src={cloudinaryUrl(selectedService.imageUrl, { width: 220, height: 160, crop: 'fill' })} alt={selectedService.name} decoding="async" />
                          ) : (
                            <SelectedIcon size={28} />
                          )}
                        </div>
                        <div className="bk-preview-info">
                          <b>{selectedService ? selectedService.name : (bn ? 'কোনো সেবা নির্বাচিত হয়নি' : 'Choose a service')}</b>
                          {selectedService ? (
                            <>
                              <small className="bk-preview-meta">
                                {requiresQuote
                                  ? (bn ? 'কোটেশন প্রয়োজন' : 'Quote required')
                                  : selectedService.startingPrice != null
                                    ? `৳${formatMoney(selectedService.startingPrice, lang)}+`
                                    : (bn ? 'কোটেশন' : 'On request')}
                                {selectedService.estimatedMinutes ? ` · ${Math.round(selectedService.estimatedMinutes / 60 * 10) / 10} hr` : ''}
                              </small>
                              <p>{selectedService.description}</p>
                            </>
                          ) : (
                            <p>{bn ? 'ডান পাশের তালিকা থেকে আপনার প্রয়োজনীয় সেবা বেছে নিন।' : 'Pick the service you need from the selector to continue.'}</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h2>{bn ? 'সেবা পরিবর্তন বা নির্বাচন করুন' : 'Choose Service'}</h2>
                      <div className="bk-field">
                        <label htmlFor="bk-service-select">{bn ? 'সেবার তালিকা' : 'Service'}</label>
                        <select id="bk-service-select" value={serviceId} onChange={(e) => { setServiceId(e.target.value); setError('') }}>
                          <option value="">{bn ? 'একটি সেবা বেছে নিন' : 'Choose a service'}</option>
                          {services.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                      {selectedService && (
                        <div className="bk-svc-pills">
                          <span>{selectedService.pricingMethod.replaceAll('_', ' ')}</span>
                          {selectedService.estimatedMinutes && <span><Clock3 size={12} /> ~{selectedService.estimatedMinutes} min</span>}
                          {selectedService.warrantyEligible && <span>{selectedService.warrantyDurationDays ? `${selectedService.warrantyDurationDays}d warranty` : 'Warranty'}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Step 2: Describe Problem */}
                {step === 2 && (
                  <div className="bk-step-split">
                    <div>
                      <h2>{bn ? 'সমস্যার বিবরণ' : 'Problem Description'}</h2>
                      <div className="bk-field">
                        <label htmlFor="bk-prob-title">{bn ? 'সমস্যার শিরোনাম' : 'Problem title'}</label>
                        <input
                          id="bk-prob-title"
                          value={problemTitle}
                          onChange={(e) => setProblemTitle(e.target.value)}
                          maxLength={160}
                          placeholder={bn ? 'যেমন: এসি ঠান্ডা হচ্ছে না' : 'e.g. Split AC not cooling properly'}
                        />
                      </div>
                      <div className="bk-field">
                        <label htmlFor="bk-prob-desc">{bn ? 'বিস্তারিত বিবরণ' : 'Describe your problem'}</label>
                        <textarea
                          id="bk-prob-desc"
                          rows={4}
                          value={problemDescription}
                          onChange={(e) => setProblemDescription(e.target.value)}
                          maxLength={2000}
                          placeholder={bn ? 'কখন থেকে সমস্যা, লক্ষণ ইত্যাদি লিখুন' : 'Share symptoms, room/floor info, or brand/model details'}
                        />
                      </div>
                    </div>

                    <div>
                      <h2>{bn ? 'ছবি ও অতিরিক্ত তথ্য' : 'Upload Images (Optional)'}</h2>
                      <div className="bk-field">
                        <label className="bk-upload-box">
                          <ImagePlus size={18} />
                          <span>{bn ? 'সর্বোচ্চ ৪টি ছবি যোগ করুন' : 'Choose Files (up to 4 photos)'}</span>
                          <input type="file" accept="image/*" multiple hidden onChange={(e) => onPickImages(e.target.files)} />
                        </label>
                        {imagePreviews.length > 0 && (
                          <div className="bk-thumb-row">
                            {imagePreviews.map((img, i) => (
                              <div key={img.url} className="bk-thumb">
                                <img src={img.url} alt={img.name} />
                                <button type="button" aria-label="Remove image" onClick={() => setImagePreviews((prev) => prev.filter((_, idx) => idx !== i))}>
                                  <X size={12} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="bk-field">
                        <label htmlFor="bk-instructions">{bn ? 'বিশেষ নির্দেশনা (ঐচ্ছিক)' : 'Special instructions (optional)'}</label>
                        <input
                          id="bk-instructions"
                          value={specialInstructions}
                          onChange={(e) => setSpecialInstructions(e.target.value)}
                          maxLength={1000}
                          placeholder={bn ? 'যেমন: লিফট নেই, গেটে কল দিন' : 'e.g. Gate pass needed, call upon arrival'}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Select Address */}
                {step === 3 && (
                  <>
                    <h2>{bn ? 'ঠিকানা নির্বাচন করুন' : 'Select Address'}</h2>
                    <p className="bk-card-sub">{bn ? 'শুধুমাত্র সক্রিয় সেবার এলাকায় বুকিং গ্রহণ করা হয়।' : 'Booking is enabled only for active service areas.'}</p>

                    {savedAddresses.length > 0 && (
                      <div className="bk-saved-list">
                        {savedAddresses.map((addr) => (
                          <button
                            key={addr.id}
                            type="button"
                            className={`bk-saved-item${selectedSavedId === addr.id ? ' is-selected' : ''}`}
                            onClick={() => applySavedAddress(addr)}
                          >
                            <MapPin size={16} />
                            <div>
                              <b>{addr.label}</b>
                              <small>{addr.formattedAddress}</small>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="bk-row-2">
                      <div className="bk-field">
                        <label htmlFor="bk-div">{bn ? 'বিভাগ' : 'Division'}</label>
                        <select id="bk-div" value={divisionId} onChange={(e) => { setSelectedSavedId(''); setDivisionId(e.target.value) }}>
                          <option value="">{bn ? 'বিভাগ বেছে নিন' : 'Choose division'}</option>
                          {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </div>
                      <div className="bk-field">
                        <label htmlFor="bk-dist">{bn ? 'জেলা' : 'District'}</label>
                        <select id="bk-dist" value={districtId} onChange={(e) => { setSelectedSavedId(''); setDistrictId(e.target.value) }} disabled={!districts.length}>
                          <option value="">{bn ? 'জেলা বেছে নিন' : 'Select district'}</option>
                          {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="bk-row-2">
                      <div className="bk-field">
                        <label htmlFor="bk-upz">{bn ? 'উপজেলা / থানা' : 'Upazila / Thana'}</label>
                        <select id="bk-upz" value={upazilaId} onChange={(e) => { setSelectedSavedId(''); setUpazilaId(e.target.value) }} disabled={!upazilas.length}>
                          <option value="">{bn ? 'থানা বেছে নিন' : 'Select upazila / thana'}</option>
                          {upazilas.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                        </select>
                      </div>
                      <div className="bk-field">
                        <label htmlFor="bk-union">{bn ? 'ইউনিয়ন / ওয়ার্ড' : 'Union / Ward'}</label>
                        <select id="bk-union" value={unionId} onChange={(e) => { setSelectedSavedId(''); setUnionId(e.target.value) }} disabled={!unions.length}>
                          <option value="">{bn ? 'ইউনিয়ন / ওয়ার্ড বেছে নিন' : 'Select union / ward'}</option>
                          {unions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                      </div>
                    </div>

                    <div className="bk-field">
                      <label htmlFor="bk-area">{bn ? 'এলাকা' : 'Area / Locality'}</label>
                      <select id="bk-area" value={areaId} onChange={(e) => { setSelectedSavedId(''); setAreaId(e.target.value) }} disabled={!areas.length}>
                        <option value="">{bn ? 'এলাকা বেছে নিন' : 'Select area'}</option>
                        {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                      </select>
                    </div>

                    <div className="bk-row-2">
                      <div className="bk-field">
                        <label htmlFor="bk-house">{bn ? 'বাসা / ভবন নম্বর' : 'House / building number'}</label>
                        <input id="bk-house" value={houseNumber} onChange={(e) => { setSelectedSavedId(''); setHouseNumber(e.target.value) }} placeholder="e.g. House 14, Flat 4B" />
                      </div>
                      <div className="bk-field">
                        <label htmlFor="bk-road">{bn ? 'রোড নম্বর' : 'Road number'}</label>
                        <input id="bk-road" value={roadNumber} onChange={(e) => { setSelectedSavedId(''); setRoadNumber(e.target.value) }} placeholder="e.g. Road 7" />
                      </div>
                    </div>

                    <div className="bk-row-2">
                      <div className="bk-field">
                        <label htmlFor="bk-postal">{bn ? 'পোস্টাল কোড (ঐচ্ছিক)' : 'Postal code (optional)'}</label>
                        <input id="bk-postal" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="e.g. 1212" />
                      </div>
                      <div className="bk-field">
                        <label htmlFor="bk-dir">{bn ? 'অতিরিক্ত নির্দেশনা' : 'Additional directions'}</label>
                        <input id="bk-dir" value={directions} onChange={(e) => setDirections(e.target.value)} placeholder="Landmark nearby" />
                      </div>
                    </div>

                    <div className="bk-field">
                      <span className="bk-label">{bn ? 'ঠিকানার ধরন' : 'Save as'}</span>
                      <div className="bk-label-chips">
                        {(['HOME', 'OFFICE', 'OTHER'] as AddressLabel[]).map((lbl) => (
                          <button
                            key={lbl}
                            type="button"
                            className={`bk-chip-btn${addressLabel === lbl ? ' is-active' : ''}`}
                            onClick={() => setAddressLabel(lbl)}
                          >
                            {lbl === 'HOME' ? (bn ? 'বাসা' : 'Home') : lbl === 'OFFICE' ? (bn ? 'অফিস' : 'Office') : (bn ? 'অন্যান্য' : 'Other')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {token && !selectedSavedId && (
                      <label className="bk-check-card">
                        <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
                        <div>
                          <b>{bn ? 'ভবিষ্যতের জন্য সংরক্ষণ করুন' : 'Save this address to my account'}</b>
                          <small>{bn ? 'পরবর্তী বুকিংয়ে দ্রুত ব্যবহার করা যাবে।' : 'Reuse this address on future bookings.'}</small>
                        </div>
                      </label>
                    )}
                  </>
                )}

                {/* Step 4: Select Schedule */}
                {step === 4 && (
                  <>
                    <h2>{bn ? 'সময়সূচি বেছে নিন' : 'Select Schedule'}</h2>
                    <p className="bk-card-sub">{bn ? 'আপনার সুবিধাজনক তারিখ ও সময় নির্বাচন করুন।' : 'Choose a preferred visit date and time window.'}</p>

                    <div className="bk-field" style={{ maxWidth: 260 }}>
                      <label htmlFor="bk-date">{bn ? 'পছন্দের তারিখ' : 'Preferred date'}</label>
                      <input id="bk-date" type="date" min={new Date().toISOString().slice(0, 10)} value={visitDate} onChange={(e) => setVisitDate(e.target.value)} />
                    </div>

                    <div className="bk-field">
                      <span className="bk-label">{bn ? 'সম্ভাব্য সময়' : 'Available time slot'}</span>
                      <div className="bk-slot-grid">
                        {TIME_SLOTS.map((slot) => (
                          <button
                            key={slot.hour}
                            type="button"
                            className={`bk-slot${slotHour === slot.hour ? ' is-active' : ''}`}
                            onClick={() => setSlotHour(slot.hour)}
                          >
                            {slot.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="bk-field">
                      <span className="bk-label">{bn ? 'বিকল্প সময় (ঐচ্ছিক)' : 'Alternative time slot (optional)'}</span>
                      <div className="bk-slot-grid">
                        {TIME_SLOTS.filter((s) => s.hour !== slotHour).map((slot) => (
                          <button
                            key={`alt-${slot.hour}`}
                            type="button"
                            className={`bk-slot${altSlotHour === slot.hour ? ' is-active' : ''}`}
                            onClick={() => setAltSlotHour((cur) => (cur === slot.hour ? null : slot.hour))}
                          >
                            {slot.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="bk-check-card">
                      <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
                      <div>
                        <b>{bn ? 'জরুরি বুকিং অনুরোধ' : 'Urgent booking request'}</b>
                        <small>{bn ? 'উপলব্ধ প্রোভাইডার থাকলে অগ্রাধিকার দেওয়া হবে।' : 'Prioritize earliest available provider if supported in your area.'}</small>
                      </div>
                    </label>
                  </>
                )}

                {/* Step 5: Booking Method */}
                {step === 5 && (
                  <>
                    <h2>{bn ? 'বুকিং পদ্ধতি নির্বাচন করুন' : 'Select Booking Method'}</h2>
                    <p className="bk-card-sub">{bn ? 'সরাসরি বুকিং বা লিখিত কোটেশন বেছে নিন।' : 'Choose instant booking or ask verified pros for written quotations.'}</p>

                    <div className="bk-method-grid">
                      <button
                        type="button"
                        className={`bk-method-card${method === 'INSTANT_BOOKING' ? ' is-active' : ''}`}
                        disabled={requiresQuote}
                        onClick={() => setMethod('INSTANT_BOOKING')}
                      >
                        <b>{bn ? 'তাৎক্ষণিক বুকিং' : 'Instant booking'}</b>
                        <p>
                          {requiresQuote
                            ? (bn ? 'এই সেবায় আগে কোটেশন বা পরিদর্শন প্রয়োজন।' : 'Unavailable for quotation or inspection-priced services.')
                            : (bn ? 'নির্ধারিত/শুরুর মূল্যে দ্রুত প্রোভাইডার ম্যাচ করুন।' : 'Match directly with an available provider using the published rate.')}
                        </p>
                      </button>
                      <button
                        type="button"
                        className={`bk-method-card${method === 'REQUEST_QUOTATION' ? ' is-active' : ''}`}
                        onClick={() => setMethod('REQUEST_QUOTATION')}
                      >
                        <b>{bn ? 'কোটেশন চান' : 'Request quotation'}</b>
                        <p>{bn ? 'একাধিক টেকনিশিয়ানের লিখিত মূল্য তুলনা করে নিশ্চিত করুন।' : 'Receive itemized quotes from providers and approve one before confirming.'}</p>
                      </button>
                    </div>
                  </>
                )}

                {/* Step 6: Review & Confirm */}
                {step === 6 && (
                  <>
                    <h2>{bn ? 'তথ্য যাচাই করুন' : 'Review Booking'}</h2>
                    <p className="bk-card-sub">{bn ? 'নিশ্চিত করার আগে সব তথ্য একবার দেখে নিন।' : 'Double-check your details before submitting the request.'}</p>

                    <div className="bk-review-table">
                      <div className="bk-review-row"><span>{bn ? 'সেবা' : 'Service'}</span><b>{selectedService?.name}</b></div>
                      <div className="bk-review-row"><span>{bn ? 'সমস্যা' : 'Problem'}</span><b>{problemTitle}</b></div>
                      <div className="bk-review-row"><span>{bn ? 'ঠিকানা' : 'Address'}</span><b>{activeAddressText} ({addressLabel})</b></div>
                      <div className="bk-review-row"><span>{bn ? 'সময়' : 'Schedule'}</span><b>{visitDate} · {slotLabel}{urgent ? ' (Urgent)' : ''}</b></div>
                      <div className="bk-review-row"><span>{bn ? 'পদ্ধতি' : 'Method'}</span><b>{method === 'INSTANT_BOOKING' ? (bn ? 'তাৎক্ষণিক বুকিং' : 'Instant booking') : (bn ? 'কোটেশন অনুরোধ' : 'Request quotation')}</b></div>
                      <div className="bk-review-row"><span>{bn ? 'আনুমানিক মূল্য' : 'Estimated price'}</span><b>{estimatedPrice != null ? `৳${formatMoney(estimatedPrice, lang)}` : (bn ? 'কোটেশনের পর নির্ধারিত' : 'Set after quotation')}</b></div>
                    </div>

                    <label className="bk-check-card" style={{ marginTop: 18 }}>
                      <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} />
                      <div>
                        <b>{bn ? 'আমি শর্তাবলী ও বাতিল নীতিতে সম্মত' : 'I accept the terms, conditions, and cancellation policy'}</b>
                        <small>{bn ? 'কাজ শুরুর আগে অতিরিক্ত খরচ হলে তা আপনার অনুমোদন ছাড়া যুক্ত হবে না।' : 'No extra charges are added without your approval.'}</small>
                      </div>
                    </label>
                  </>
                )}

                {/* Bottom Wizard Bar */}
                <div className="bk-nav-actions">
                  <button
                    type="button"
                    className="bk-btn-back"
                    disabled={step === 1}
                    onClick={() => { setError(''); setStep((s) => Math.max(1, s - 1)) }}
                  >
                    <ArrowLeft size={15} /> {bn ? 'পেছনে' : 'Back'}
                  </button>

                  <div className="bk-summary-inline">
                    <span>{selectedService ? selectedService.name : '—'}</span>
                    <b>{estimatedPrice != null ? `৳${formatMoney(estimatedPrice, lang)}` : (bn ? 'কোটেশন' : 'Quote')}</b>
                  </div>

                  {step < 6 ? (
                    <button type="button" className="bk-btn-next" onClick={goNext}>
                      {bn ? 'পরবর্তী ধাপ' : 'Next Step'} <ArrowRight size={15} />
                    </button>
                  ) : (
                    <button type="button" className="bk-btn-next" disabled={submitting} onClick={() => void submitBooking()}>
                      {submitting
                        ? (bn ? 'জমা হচ্ছে…' : 'Submitting…')
                        : token
                          ? (bn ? 'বুকিং নিশ্চিত করুন' : 'Confirm Booking')
                          : (bn ? 'সাইন ইন ও নিশ্চিত' : 'Sign in & Confirm')}
                      <Check size={15} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <CustomerFooter lang={lang} siteInfo={meta?.siteInfo} />

      {authMode && <CustomerAuthModal initialMode={authMode} onClose={() => setAuthMode(null)} />}
    </div>
  )
}
