import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

interface CacheEntry {
  data: unknown
  expiresAt: number
}

const getCache = new Map<string, CacheEntry>()
const inFlightGets = new Map<string, Promise<{ data: unknown }>>()
const MAX_CACHE_ENTRIES = 200
const SESSION_CACHE_PREFIX = 'bb_public_get_v1:'
const STALE_WINDOW_MS = 10 * 60_000
const LOGIN_USER_SNAPSHOT_KEY = 'bb_login_user_snapshot_v1'
const LOGIN_USER_SNAPSHOT_MAX_AGE_MS = 30_000

type LoginUserSnapshot = { accessToken: string; createdAt: number; user: unknown }

/** Keep the account returned by a successful login ready for the first workspace render. */
export function saveFreshLoginUser<T>(accessToken: string, user: T): void {
  try {
    sessionStorage.setItem(LOGIN_USER_SNAPSHOT_KEY, JSON.stringify({ accessToken, user, createdAt: Date.now() } satisfies LoginUserSnapshot))
  } catch { /* session storage is optional */ }
}

/** Reuse only the just-authenticated user, and only while its token still matches. */
export function readFreshLoginUser<T>(): T | null {
  try {
    const token = sessionStorage.getItem('bb_access_token')
    const serialized = sessionStorage.getItem(LOGIN_USER_SNAPSHOT_KEY)
    if (!token || !serialized) return null
    const snapshot = JSON.parse(serialized) as LoginUserSnapshot
    if (snapshot.accessToken !== token || Date.now() - snapshot.createdAt > LOGIN_USER_SNAPSHOT_MAX_AGE_MS) {
      sessionStorage.removeItem(LOGIN_USER_SNAPSHOT_KEY)
      return null
    }
    return snapshot.user as T
  } catch {
    return null
  }
}

function buildCacheKey(url: string, params?: Record<string, unknown>): string {
  if (!params) return url
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(String(params[k]))}`)
    .join('&')
  return sorted ? `${url}?${sorted}` : url
}

function readCacheEntry(key: string): CacheEntry | null {
  const hit = getCache.get(key)
  if (hit) return hit
  try {
    const persisted = sessionStorage.getItem(SESSION_CACHE_PREFIX + key)
    if (!persisted) return null
    const entry = JSON.parse(persisted) as CacheEntry
    getCache.set(key, entry)
    return entry
  } catch {
    return null
  }
}

/**
 * Synchronously returns a fresh (or recently stale) cached payload for instant
 * Frame-0 rendering — zero skeleton flash on revisit or back/forward navigation.
 */
export function readCachedSync<T>(
  url: string,
  params?: Record<string, unknown>,
  allowStale = true,
): T | null {
  const entry = readCacheEntry(buildCacheKey(url, params))
  if (!entry) return null
  const now = Date.now()
  if (entry.expiresAt > now) return entry.data as T
  if (allowStale && entry.expiresAt + STALE_WINDOW_MS > now) return entry.data as T
  return null
}

const isPublicCacheableUrl = (url: string) => {
  const path = url.split('?')[0].replace(/^\//, '')
  return (
    path.startsWith('categories') ||
    path.startsWith('locations') ||
    path === 'services' ||
    path.startsWith('services/') ||
    path.startsWith('public/') ||
    path === 'providers/featured' ||
    path === 'providers/search' ||
    /^providers\/[^/]+\/(public|profile)$/.test(path)
  )
}

/**
 * In-memory + sessionStorage GET cache with in-flight request deduplication
 * for public read endpoints (and in-memory only for private workspace views).
 */
export async function cachedGet<T>(
  url: string,
  params?: Record<string, unknown>,
  ttlMs = 60_000,
): Promise<{ data: T }> {
  const key = buildCacheKey(url, params)
  const now = Date.now()
  const entry = readCacheEntry(key)
  if (entry && entry.expiresAt > now) {
    return { data: entry.data as T }
  }
  const existing = inFlightGets.get(key)
  if (existing) {
    return existing as Promise<{ data: T }>
  }
  const promise = api
    .get<T>(url, params ? { params } : undefined)
    .then((res) => {
      if (getCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = getCache.keys().next().value
        if (oldestKey) getCache.delete(oldestKey)
      }
      const nextEntry = { data: res.data, expiresAt: Date.now() + ttlMs }
      getCache.set(key, nextEntry)
      if (isPublicCacheableUrl(url)) {
        try { sessionStorage.setItem(SESSION_CACHE_PREFIX + key, JSON.stringify(nextEntry)) } catch { /* session storage is optional */ }
      }
      return { data: res.data }
    })
    .finally(() => {
      inFlightGets.delete(key)
    })
  inFlightGets.set(key, promise as Promise<{ data: unknown }>)
  return promise
}

/** Fire-and-forget hover/intent prefetch for near-instant route transitions. */
export function prefetchGet(
  url: string,
  params?: Record<string, unknown>,
  ttlMs = 120_000,
): void {
  void cachedGet(url, params, ttlMs).catch(() => {})
}

export function clearPublicGetCache() {
  getCache.clear()
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = sessionStorage.key(index)
      if (key?.startsWith(SESSION_CACHE_PREFIX)) sessionStorage.removeItem(key)
    }
  } catch { /* session storage is optional */ }
}

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('bb_access_token')
  const method = (config.method ?? 'get').toLowerCase()
  const path = (config.url ?? '').split('?')[0].replace(/^\//, '')
  const isPublicAuthRequest = path === 'auth/login' || path === 'auth/register' || path === 'auth/google' || path === 'auth/admin/google' || path === 'auth/password-reset/request' || path === 'auth/password-reset/verify' || path === 'auth/password-reset/confirm'
  const isPublicRead = method === 'get' && (
    path.startsWith('categories') ||
    path.startsWith('locations') ||
    path.startsWith('services/') ||
    path.startsWith('public/') ||
    path === 'providers/featured' ||
    path === 'providers/search' ||
    /^providers\/[^/]+\/(public|profile)$/.test(path) ||
    /^providers\/[^/]+\/portfolio\/[^/]+\/image$/.test(path)
  )

  // Do not let an expired browser session poison public homepage requests or
  // a fresh login attempt. Protected API calls still carry the bearer token.
  if (token && !isPublicAuthRequest && !isPublicRead) {
    config.headers.Authorization = `Bearer ${token}`
  } else {
    delete config.headers.Authorization
  }
  return config
})

let sessionCheck: Promise<boolean> | null = null

api.interceptors.response.use((response) => {
  const method = (response.config.method ?? 'get').toLowerCase()
  if (method !== 'get') clearPublicGetCache()
  return response
}, async (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    const requestUrl = error.config?.url ?? ''
    const currentPath = window.location.pathname
    const isAdminPage = currentPath.startsWith('/admin') && currentPath !== '/admin/login'
    if (requestUrl.includes('/auth/me') || requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register') || requestUrl.includes('/auth/google') || requestUrl.includes('/auth/admin/google') || requestUrl.includes('/auth/password-reset/')) {
      if (requestUrl.includes('/auth/me')) sessionStorage.removeItem('bb_access_token')
      return Promise.reject(error)
    }

    const token = sessionStorage.getItem('bb_access_token')
    if (!token) return Promise.reject(error)

    // A 401 from one module can also mean an endpoint-specific auth issue.
    // Confirm the bearer token itself before clearing the user's session.
    if (!sessionCheck) {
      sessionCheck = axios.get(`${api.defaults.baseURL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then(() => true).catch(() => false).finally(() => { sessionCheck = null })
    }
    const sessionIsValid = await sessionCheck
    if (!sessionIsValid) {
      sessionStorage.removeItem('bb_access_token')
      if (isAdminPage) {
        window.location.replace('/admin/login')
      } else if (currentPath !== '/' && currentPath !== '/login') {
        sessionStorage.setItem('bb_session_expired_notice', '1')
        sessionStorage.setItem('bb_resume_after_login', `${currentPath}${window.location.search}${window.location.hash}`)
        window.location.replace('/?auth=login')
      }
    }
  }
  return Promise.reject(error)
})

export function messageForError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const requestUrl = error.config?.url ?? ''
    if (error.response?.status === 401 && requestUrl.includes('/auth/login')) {
      return 'Email or password is incorrect. Check both and try again.'
    }
    return error.response?.data?.message ?? (error.response?.status === 401
      ? 'Your session is no longer valid. Sign in again to continue.'
      : error.response?.status === 403
        ? 'Your account does not have permission for this action. Ask an administrator to review your access.'
        : 'The request could not be completed. Please try again.')
  }
  return 'Something went wrong. Please try again.'
}

export type Role = 'CUSTOMER' | 'PROVIDER' | 'SERVICE_MANAGER' | 'REGIONAL_OPERATOR' | 'SUPPORT_AGENT' | 'ADMIN'
export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION' | 'DELETED'

export interface Account {
  id: string
  fullName: string
  email: string
  phone: string | null
  role: Role
  status: AccountStatus
  emailVerified: boolean
  createdAt: string
}

export interface AdminUserCredentialResult {
  user: Account
  emailSent: boolean
  message: string
  temporaryPassword: string | null
}

export interface Page<T> {
  content: T[]
  number: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface Overview {
  users: {
    customers: number
    providers: number
    activeProviders: number
    pendingProviders: number
    suspendedProviders: number
    managers: number
    regionalOperators: number
    supportAgents: number
    activeAccounts: number
    inactiveAccounts: number
    suspendedAccounts: number
    pendingVerificationAccounts: number
  }
  bookings: {
    total: number | null
    pending: number | null
    confirmed: number | null
    active: number | null
    completed: number | null
    cancelled: number | null
    disputed: number | null
  }
  finances: {
    totalBookingValue: number | null
    completedServiceValue: number | null
    platformCommission: number | null
    providerEarnings: number | null
    totalRefunds: number | null
    pendingPayouts: number | null
    completedPayouts: number | null
  }
  platform: {
    activeCategories: number | null
    activeServices: number
    activeLocations: number | null
    totalSupportTickets: number | null
    openDisputes: number | null
    averageRating: number | null
  }
  charts: Record<'monthlyBookings' | 'monthlyRevenue' | 'registrations' | 'categoryPopularity' | 'divisionDemand' | 'providerPerformance' | 'customerSatisfaction' | 'paymentMethods', { label: string; value: number }[]>
}

export interface AuditRecord {
  id: string
  actorId: string
  actorRole: string | null
  actionType: string
  entityType: string
  entityId: string
  previousValue: string | null
  newValue: string | null
  remoteAddress: string | null
  userAgent: string | null
  occurredAt: string
}

export type ManagerRegion = string
export type ManagerPermission = 'BOOKINGS_VIEW' | 'BOOKINGS_MANAGE' | 'BOOKING_ESCALATE' | 'QUOTATIONS_REVIEW' | 'QUOTATIONS_MONITOR' | 'QUOTATION_ESCALATE' | 'CUSTOMERS_VIEW' | 'CUSTOMER_ABUSE_ESCALATE' | 'PROVIDERS_VIEW' | 'PROVIDER_REVIEW_RECOMMEND' | 'PROVIDER_MISCONDUCT_ESCALATE' | 'SERVICES_VIEW' | 'SERVICE_SUGGEST' | 'SERVICE_DESCRIPTION_UPDATE' | 'SERVICE_ACTIVATION_REQUEST' | 'PRICING_VIEW' | 'PRICING_SUGGEST' | 'PRICING_ADJUST' | 'SERVICE_AREAS_VIEW' | 'SERVICE_AREA_EXPANSION_RECOMMEND' | 'SCHEDULE_VIEW' | 'MISSED_APPOINTMENT_ESCALATE' | 'COMPLAINTS_MANAGE' | 'COMPLAINTS_VIEW' | 'COMPLAINTS_ASSIGN' | 'COMPLAINTS_NOTE' | 'COMPLAINTS_ESCALATE' | 'REFUNDS_VIEW' | 'REFUNDS_RECOMMEND' | 'REFUNDS_ESCALATE' | 'PROVIDER_PERFORMANCE_VIEW' | 'REVENUE_REPORT_VIEW' | 'PROMOTIONS_VIEW' | 'PROMOTION_REQUEST' | 'REPORTS_VIEW'

export type AccessPermission = 'USER_VIEW'|'USER_UPDATE'|'CUSTOMER_VIEW'|'PROVIDER_VIEW'|'PROVIDER_MANAGE'|'PROVIDER_VERIFY'|'BOOKING_VIEW'|'BOOKING_MANAGE'|'QUOTATION_VIEW'|'QUOTATION_MANAGE'|'SERVICE_VIEW'|'SERVICE_CREATE'|'SERVICE_UPDATE'|'PRICE_UPDATE'|'SERVICE_AREA_MANAGE'|'PAYMENT_VIEW'|'PAYMENT_RECONCILE'|'REFUND_VIEW'|'REFUND_APPROVE'|'PAYOUT_VIEW'|'PAYOUT_APPROVE'|'COMMISSION_MANAGE'|'REVIEW_MANAGE'|'DISPUTE_VIEW'|'DISPUTE_MANAGE'|'WARRANTY_MANAGE'|'PROMOTION_MANAGE'|'NOTIFICATION_MANAGE'|'SUPPORT_MANAGE'|'REPORT_VIEW'|'AUDIT_VIEW'|'LOCATION_MANAGE'|'SYSTEM_SETTINGS_MANAGE'
export interface AccessRoleRecord { id:string; name:string; description:string|null; permissions:AccessPermission[]; assignedUsers:number; createdAt:string; updatedAt:string }
export interface AccessPermissionRecord { code:AccessPermission; group:string; description:string }
export interface UserAccessRoles { userId:string; roles:{roleId:string;roleName:string;permissions:AccessPermission[];assignedAt:string;assignedBy:string}[] }

export interface ManagerAccount {
  id: string
  fullName: string
  email: string
  phone: string | null
  status: AccountStatus
  emailVerified: boolean
  createdAt: string
  categorySlugs: string[]
  regions: ManagerRegion[]
  permissions: ManagerPermission[]
}

export interface ManagerOptions {
  categorySlugs: string[]
  regions: { code: string; name: string }[]
  permissions: ManagerPermission[]
}

export type LocationLevel = 'COUNTRY'|'DIVISION'|'DISTRICT'|'UPAZILA_THANA'|'UNION_WARD'|'AREA_LOCALITY'
export interface LocationRecord {
  id: string
  parentId: string | null
  name: string
  code: string
  level: LocationLevel
  active: boolean
  regionalOperatorId: string | null
  createdAt: string
  updatedAt: string
}
export type ServiceCoverageStatus = 'ACTIVE'|'COMING_SOON'|'NOT_AVAILABLE'
export interface PublicLocation {
  id: string
  parentId: string | null
  name: string
  code: string
  level: LocationLevel
  serviceStatus: ServiceCoverageStatus
}

export interface ServiceAreaRecord {
  locationId: string
  parentId: string | null
  name: string
  code: string
  level: LocationLevel
  locationActive: boolean
  explicitlyConfigured: boolean
  explicitCoverageActive: boolean | null
  explicitCoverageStatus: ServiceCoverageStatus | null
  coverageStatus: ServiceCoverageStatus
  covered: boolean
  coverageSourceLocationId: string | null
  coverageSourceName: string | null
  serviceManagerId: string | null
  serviceManagerName: string | null
  regionalOperatorId: string | null
  regionalOperatorName: string | null
  assignedProviders: number
  availableProviders: number
}

export interface ServiceAreaDashboard {
  activeLocations: number
  coveredLocations: number
  unservedLeafLocations: number
  availableProviders: number
  locations: ServiceAreaRecord[]
  totalLocations: number
  totalPages: number
  page: number
  size: number
}

export interface ServiceAreaOptions {
  managers: { id: string; name: string; email: string }[]
  regionalOperators: { id: string; name: string; email: string }[]
}

export interface ProviderAreaAvailability {
  providerId: string
  fullName: string
  email: string
  accountStatus: AccountStatus
  assigned: boolean
  available: boolean
}

export type PricingMethod = 'FIXED_PRICE'|'STARTING_FROM'|'QUOTATION_REQUIRED'|'INSPECTION_REQUIRED'
export interface ManagedService {
  id:string
  categorySlug:string
  name:string
  slug:string
  description:string
  pricingMethod:PricingMethod
  startingPrice:number|null
  estimatedMinutes:number|null
  includedTasks:string[]
  excludedTasks:string[]
  requirements:string[]
  warrantyEligible:boolean
  warrantyDurationDays:number|null
  warrantyTerms:string|null
  active:boolean
  createdAt:string
  updatedAt:string
}
export type PricingAdjustmentMode = 'FIXED_AMOUNT' | 'PERCENTAGE'
export interface PricingAdditionalCharge { name: string; amount: number }
export interface PricingRegionalAdjustment { locationId: string; locationName: string | null; mode: PricingAdjustmentMode; value: number; note: string | null }
export interface PricingVersion {
  id: string
  serviceId: string
  serviceName: string
  categorySlug: string
  effectiveFrom: string
  lifecycle: 'CURRENT' | 'SCHEDULED' | 'SUPERSEDED' | 'CANCELLED'
  defaultPrice: number
  minimumPrice: number
  startingPrice: number | null
  inspectionFee: number | null
  additionalCharges: PricingAdditionalCharge[]
  regionalAdjustments: PricingRegionalAdjustment[]
  reason: string
  createdBy: string
  createdAt: string
}
export interface PricingServiceSummary {
  id: string
  name: string
  categorySlug: string
  active: boolean
  currentVersion: PricingVersion | null
  nextVersion: PricingVersion | null
  versionCount: number
}
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'PROVIDER_ASSIGNED' | 'PROVIDER_ON_THE_WAY' | 'ARRIVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CUSTOMER_CONFIRMED' | 'CLOSED' | 'CANCELLED' | 'REJECTED' | 'EXPIRED' | 'DISPUTED' | 'ACTIVE'
export interface AdminBooking {
  id: string
  bookingReference: string
  customerId: string
  customerName: string | null
  customerEmail: string | null
  providerId: string | null
  providerName: string | null
  providerEmail: string | null
  serviceId: string
  serviceName: string | null
  locationId: string
  locationName: string | null
  serviceAddress: string
  scheduledAt: string
  bookingValue: number
  status: BookingStatus
  delayed: boolean
  cancellationReason: string | null
  disputeSummary: string | null
  createdAt: string
  updatedAt: string
  specialInstructions?: string | null
  problemTitle?: string | null
  problemDescription?: string | null
  requestExpiresAt?: string | null
  bookingMethod?: 'INSTANT_BOOKING'|'REQUEST_QUOTATION'
}
export interface BookingDashboard { total: number; pending: number; confirmed: number; active: number; completed: number; cancelled: number; disputed: number; delayed: number }
export interface BookingStatusHistory { id: string; previousStatus: BookingStatus | null; newStatus: BookingStatus; reason: string; changedBy: string; source: string; occurredAt: string }
export interface BookingAdminNote { id: string; authorId: string; authorName: string | null; note: string; createdAt: string }
export interface ServiceCategory {
  id:string
  parentId:string|null
  name:string
  slug:string
  description:string|null
  imageUrl:string|null
  iconKey:string|null
  displayOrder:number
  active:boolean
  createdAt:string
  updatedAt:string
}
export interface ProviderCapability {
  id:string; providerId:string; serviceId:string; serviceName:string|null; categorySlug:string|null
  experienceYears:number; proposedPrice:number|null; enabled:boolean; status:'PENDING'|'APPROVED'|'REJECTED'
  decisionReason:string|null; updatedAt:string
}
export interface ProviderServiceArea {
  locationId:string; parentId:string|null; name:string; code:string; level:LocationLevel
  coverageStatus:ServiceCoverageStatus; selected:boolean; available:boolean; travelDistanceKm:number|null
}
export interface AccountInsights {
  userId: string
  role: string
  bookingStats: { total: number; completed: number; active: number; cancelled: number; disputed: number; totalValue: number }
  recentBookings: { id: string; reference: string; serviceName: string; status: string; value: number | null; scheduledAt: string | null; cancellationReason: string | null }[]
  complaintStats: { total: number; open: number; resolved: number }
  recentComplaints: { id: string; reference: string; kind: string; category: string; status: string; description: string; createdAt: string }[]
  suspiciousSignals: string[]
  serviceCategories: string[]
  serviceAreas: string[]
  providerPerformance: { completedJobs: number; cancelledJobs: number; totalJobs: number; averageRating: number | null; reviewCount: number } | null
}
