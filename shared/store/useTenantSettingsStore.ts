import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// ── Settings interfaces ───────────────────────────────────────────────────────

interface JobSettings {
  alertsSentOutTime: string
  ccAlertsEmail: string
  enableAutoLogout: string
  limitCalendarLoadValue: number
  limitCalendarLoadUnit: string
  limitVisibleJobsPerDay: string
  redefineMaterialsAs: string
  redefineProblemAs: string
  redefineSolutionAs: string
  defaultJobLengthMinutes: number
  useJobCalendarAs: string
  placeJobNotesIntoJobNotes: string
  [key: string]: string | number
}

interface JobAppSettings {
  baseHourlyRate: number
  currency: string
  distanceUnit: string
  enableGps: string
  enableOfflineMode: string
  enablePhotoUpload: string
  enableSignature: string
  maxPhotosPerJob: number
  requireJobCompletion: string
  showPricing: string
  timeRoundingMinutes: number
  [key: string]: string | number
}

interface QuoteSettings {
  alertsSentOutTime: string
  ccAlertsEmail: string
  enableAutoLogout: string
  limitCalendarLoadValue: number
  limitCalendarLoadUnit: string
  limitVisibleQuotesPerDay: string
  redefineMaterialsAs: string
  redefineProblemAs: string
  redefineSolutionAs: string
  defaultQuoteLengthMinutes: number
  useQuoteCalendarAs: string
  placeQuoteNotesIntoJobNotes: string
  [key: string]: string | number
}

interface RosterSettings {
  autoAssignRoles: string
  genericRoleName: string
  limitRosterLoadValue: number
  limitRosterLoadUnit: string
  limitVisibleEmployeesPerDay: string
  defaultRosterLengthMinutes: number
  showCompanyEmailAsEmployee: string
  useHoursAutoCalculate: string
  useJobTitleOrRoles: string
  useRosterAs: string
  [key: string]: string | number
}

interface OverdueInvoiceSettings {
  overdueEmailIntervalDays: number
  useContactsForOverdueEmails: string
  autoSendOverdueNotices: string
  [key: string]: string | number
}

// ── List interfaces ───────────────────────────────────────────────────────────

export interface TenantItem {
  id: string
  name: string
  description: string | null
  price: number
}

export interface TenantExtra {
  id: string
  name: string
  createdAt: string
}

export interface TenantKey {
  id: string
  key: string
  propertyId: string
  createdAt: string
  property: { id: string; name: string; address: string }
}

export interface TenantService {
  id: string
  name: string
}

export interface IntegrationCredential {
  id: string
  provider: string
  status: string
  configJson?: Record<string, any>
  accessToken?: string | null
}

// ── Store state ───────────────────────────────────────────────────────────────

interface TenantSettingsState {
  // Settings
  jobSettings: JobSettings | null
  jobAppSettings: JobAppSettings | null
  quoteSettings: QuoteSettings | null
  rosterSettings: RosterSettings | null
  overdueInvoiceSettings: OverdueInvoiceSettings | null
  // Lists
  items: TenantItem[]
  extras: TenantExtra[]
  keys: TenantKey[]
  services: TenantService[]
  integrationCredentials: IntegrationCredential[]
  // Actions
  fetchTenantSettings: (tenantId: string, accessToken: string) => Promise<void>
  setJobSettings: (settings: JobSettings) => void
  clearTenantSettings: () => void
}

const getApiUrl = () => process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

const emptyState = {
  jobSettings: null,
  jobAppSettings: null,
  quoteSettings: null,
  rosterSettings: null,
  overdueInvoiceSettings: null,
  items: [],
  extras: [],
  keys: [],
  services: [],
  integrationCredentials: [],
}

export const useTenantSettingsStore = create<TenantSettingsState>()(
  persist(
    (set) => ({
      ...emptyState,

      fetchTenantSettings: async (tenantId: string, accessToken: string) => {
        const base = getApiUrl()
        const headers: HeadersInit = accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : {}

        const toArray = (r: PromiseSettledResult<any>) =>
          r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : []

        const toObj = (r: PromiseSettledResult<any>) =>
          r.status === 'fulfilled' ? r.value : null

        const [job, jobApp, quote, roster, overdue, items, extras, keys, services, integrations] =
          await Promise.allSettled([
            fetch(`${base}/tenants/${tenantId}/job-settings`, { headers }).then(r => r.ok ? r.json() : null),
            fetch(`${base}/tenants/${tenantId}/job-app-settings`, { headers }).then(r => r.ok ? r.json() : null),
            fetch(`${base}/tenants/${tenantId}/quote-settings`, { headers }).then(r => r.ok ? r.json() : null),
            fetch(`${base}/tenants/${tenantId}/roster-settings`, { headers }).then(r => r.ok ? r.json() : null),
            fetch(`${base}/tenants/${tenantId}/overdue-invoice-settings`, { headers }).then(r => r.ok ? r.json() : null),
            fetch(`${base}/tenants/${tenantId}/tenant-items`, { headers }).then(r => r.ok ? r.json() : []),
            fetch(`${base}/tenants/${tenantId}/tenant-extras`, { headers }).then(r => r.ok ? r.json() : []),
            fetch(`${base}/tenants/${tenantId}/tenant-keys`, { headers }).then(r => r.ok ? r.json() : []),
            fetch(`${base}/tenants/${tenantId}/services`, { headers }).then(r => r.ok ? r.json() : []),
            fetch(`${base}/integrations/tenant/${tenantId}`, { headers }).then(r => r.ok ? r.json() : []),
          ])

        set({
          jobSettings: toObj(job),
          jobAppSettings: toObj(jobApp),
          quoteSettings: toObj(quote),
          rosterSettings: toObj(roster),
          overdueInvoiceSettings: toObj(overdue),
          items: toArray(items),
          extras: toArray(extras),
          keys: toArray(keys),
          services: toArray(services),
          integrationCredentials: toArray(integrations),
        })
      },

      setJobSettings: (settings: JobSettings) => set({ jobSettings: settings }),

      clearTenantSettings: () => set(emptyState),
    }),
    {
      name: 'tenant-settings-storage',
    }
  )
)
