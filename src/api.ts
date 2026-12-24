import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('bb_access_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use((response) => response, async (error) => {
  if (axios.isAxiosError(error) && error.response?.status === 401) {
    const requestUrl = error.config?.url ?? ''
    const isAdminPage = window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login'
    if (!isAdminPage || requestUrl.includes('/auth/me')) {
      sessionStorage.removeItem('bb_access_token')
      if (isAdminPage) window.location.replace('/admin/login')
      return Promise.reject(error)
    }

    // A module endpoint can reject independently. Only end the admin session
    // after the same bearer token also fails the authenticated account check.
    const token = sessionStorage.getItem('bb_access_token')
    if (!token) {
      window.location.replace('/admin/login')
      return Promise.reject(error)
    }
    try {
      await axios.get(`${api.defaults.baseURL}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
    } catch {
      sessionStorage.removeItem('bb_access_token')
      window.location.replace('/admin/login')
    }
  }
  return Promise.reject(error)
})

export function messageForError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? (error.response?.status === 401
      ? 'Your session expired. Sign in again.'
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
  actionType: string
  entityType: string
  entityId: string
  previousValue: string | null
  newValue: string | null
  remoteAddress: string | null
  occurredAt: string
}

export type ManagerRegion = string
export type ManagerPermission = 'BOOKINGS_VIEW' | 'BOOKINGS_MANAGE' | 'QUOTATIONS_REVIEW' | 'CUSTOMERS_VIEW' | 'PROVIDERS_VIEW' | 'COMPLAINTS_MANAGE' | 'REPORTS_VIEW'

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

export interface ServiceAreaRecord {
  locationId: string
  parentId: string | null
  name: string
  code: string
  level: LocationLevel
  locationActive: boolean
  explicitlyConfigured: boolean
  explicitCoverageActive: boolean | null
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
