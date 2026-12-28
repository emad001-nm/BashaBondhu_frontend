import {
  Bug,
  Droplets,
  Fan,
  Hammer,
  House,
  Paintbrush,
  Sparkles,
  Truck,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { ServiceCoverageStatus } from '../../api'

export interface PublicCategory {
  id: string
  parentId: string | null
  name: string
  slug: string
  description: string | null
  imageUrl: string | null
  iconKey: string | null
}

export interface PublicService {
  id: string
  categorySlug: string
  name: string
  slug: string
  description: string
  pricingMethod: 'FIXED_PRICE' | 'STARTING_FROM' | 'QUOTATION_REQUIRED' | 'INSPECTION_REQUIRED'
  startingPrice: number | null
  estimatedMinutes: number | null
  warrantyEligible: boolean
  warrantyDurationDays?: number | null
}

export interface PublicProviderReview {
  id: string
  reviewerName: string
  serviceName: string
  rating: number
  body: string
  createdAt: string
}

export interface PublicProvider {
  id: string
  displayName: string
  photoUrl: string | null
  verified: boolean
  joinedAt: string
  yearsOfExperience: number | null
  experienceMonths: number
  availabilityStatus: 'AVAILABLE' | 'UNAVAILABLE' | 'PAUSED'
  bookingAvailable: boolean
  averageRating: number | null
  reviewCount: number
  completedJobs: number
  startingServicePrice: number | null
  serviceAreas: string[]
  categories: string[]
  skills: string[]
  recentReviews: PublicProviderReview[]
}

export function formatExperience(months: number, lang: 'en' | 'bn', yearsOverride?: number | null): string {
  if (yearsOverride != null && yearsOverride > 0) {
    return lang === 'bn' ? `${yearsOverride}+ বছর অভিজ্ঞতা` : `${yearsOverride}+ yr${yearsOverride > 1 ? 's' : ''} exp`
  }
  if (!months || months < 1) return lang === 'bn' ? 'নতুন' : 'New'
  if (months < 12) return lang === 'bn' ? `${months} মাস প্ল্যাটফর্মে` : `${months} mo on platform`
  const years = Math.floor(months / 12)
  return lang === 'bn' ? `${years}+ বছর প্ল্যাটফর্মে` : `${years}+ yr${years > 1 ? 's' : ''} on platform`
}

export interface SiteInfo {
  platformName: string
  homepageHeroImageUrl: string | null
  contactEmail: string | null
  supportPhone: string | null
  defaultLanguage: string
  defaultCurrency: string
  cancellationPolicy: string
  privacyPolicy: string
  termsAndConditions: string
}

export interface Testimonial {
  id: string
  customerName: string
  serviceName: string
  rating: number
  body: string
  createdAt: string
}

export interface PublicPromotion {
  id: string
  code: string
  name: string
  description: string | null
  discountType: 'FIXED_AMOUNT' | 'PERCENTAGE'
  discountAmount: number
  minimumBookingValue: number
  maximumDiscount: number | null
  expiresOn: string
  eligibleServiceCount: number
  eligibleLocationCount: number
}

export interface CoverageDivision {
  id: string
  name: string
  code: string
  status: ServiceCoverageStatus
  activeDistricts: number
  totalDistricts: number
  availableProviders: number
}

export interface PublicAnnouncement {
  id: string
  title: string
  body: string
  publishedAt: string
}

export interface HomepageMeta {
  siteInfo: SiteInfo
  testimonials: Testimonial[]
  activePromotions: PublicPromotion[]
  coverageDivisions: CoverageDivision[]
  announcements: PublicAnnouncement[]
}

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  electrical: Zap,
  plumbing: Droplets,
  ac: Fan,
  appliance: Wrench,
  cleaning: Sparkles,
  pest: Bug,
  carpentry: Hammer,
  painting: Paintbrush,
  shifting: Truck,
  home: Truck,
  general: House,
  maintenance: House,
}

export function resolveCategoryIcon(slug: string, iconKey?: string | null): LucideIcon {
  const key = (iconKey || '').toLowerCase()
  if (CATEGORY_ICONS[key]) return CATEGORY_ICONS[key]
  const s = slug.toLowerCase()
  if (s.includes('electr')) return Zap
  if (s.includes('plumb')) return Droplets
  if (s.includes('ac') || s.includes('cool')) return Fan
  if (s.includes('applian')) return Wrench
  if (s.includes('clean')) return Sparkles
  if (s.includes('pest')) return Bug
  if (s.includes('carpent') || s.includes('wood')) return Hammer
  if (s.includes('paint') || s.includes('renov')) return Paintbrush
  if (s.includes('shift') || s.includes('mov')) return Truck
  return House
}

export const CATEGORY_TONES: Record<string, { bg: string; fg: string }> = {
  electrical: { bg: '#fef6e6', fg: '#b86e00' },
  plumbing: { bg: '#eaf3fb', fg: '#1d65a6' },
  ac: { bg: '#e8f6f4', fg: '#0a7c73' },
  appliance: { bg: '#f0f1f8', fg: '#43539b' },
  cleaning: { bg: '#ebf7ef', fg: '#1e7b49' },
  pest: { bg: '#fdedec', fg: '#b53d33' },
  carpentry: { bg: '#f6f0e8', fg: '#85582d' },
  painting: { bg: '#f4eef9', fg: '#6b469c' },
  shifting: { bg: '#eef2f5', fg: '#334e68' },
  maintenance: { bg: '#edf4f0', fg: '#2f6b55' },
}

export function resolveCategoryTone(slug: string, iconKey?: string | null): { bg: string; fg: string } {
  const key = (iconKey || '').toLowerCase()
  if (CATEGORY_TONES[key]) return CATEGORY_TONES[key]
  const s = slug.toLowerCase()
  if (s.includes('electr')) return CATEGORY_TONES.electrical
  if (s.includes('plumb')) return CATEGORY_TONES.plumbing
  if (s.includes('ac') || s.includes('cool')) return CATEGORY_TONES.ac
  if (s.includes('applian')) return CATEGORY_TONES.appliance
  if (s.includes('clean')) return CATEGORY_TONES.cleaning
  if (s.includes('pest')) return CATEGORY_TONES.pest
  if (s.includes('carpent') || s.includes('wood')) return CATEGORY_TONES.carpentry
  if (s.includes('paint') || s.includes('renov')) return CATEGORY_TONES.painting
  if (s.includes('shift') || s.includes('mov')) return CATEGORY_TONES.shifting
  return CATEGORY_TONES.maintenance
}

export const QUICK_SEARCH_CHIPS = [
  { labelEn: 'AC Servicing', labelBn: 'এসি সার্ভিসিং', term: 'ac' },
  { labelEn: 'Electrical', labelBn: 'ইলেকট্রিক্যাল', term: 'electrical' },
  { labelEn: 'Plumbing', labelBn: 'প্লাম্বিং', term: 'plumbing' },
  { labelEn: 'Home Cleaning', labelBn: 'হোম ক্লিনিং', term: 'cleaning' },
]

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

export function formatMoney(amount: number, lang: 'en' | 'bn') {
  return Number(amount).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-BD')
}

export function formatDate(iso: string, lang: 'en' | 'bn') {
  try {
    return new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-BD', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return iso
  }
}

export function formatMonthYear(iso: string, lang: 'en' | 'bn') {
  try {
    return new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-BD', {
      year: 'numeric',
      month: 'short',
    })
  } catch {
    return iso
  }
}

/**
 * Serves appropriately sized Cloudinary WebP/AVIF assets via edge transformations
 * so icons and cards do not download full 1200-1600px images.
 */
export function cloudinaryUrl(
  url: string | null | undefined,
  options: { width: number; height?: number; crop?: 'fill' | 'limit'; gravity?: 'face' | 'auto' } = { width: 480 },
): string {
  if (!url) return ''
  if (!url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url
  const parts = ['f_auto', 'q_auto', `w_${options.width}`]
  if (options.height) parts.push(`h_${options.height}`)
  parts.push(`c_${options.crop ?? (options.height ? 'fill' : 'limit')}`)
  if (options.gravity) parts.push(`g_${options.gravity}`)
  const transform = parts.join(',')
  return url.replace(/\/image\/upload\/(?:[^/]*f_auto[^/]*\/)?/, `/image/upload/${transform}/`)
}
