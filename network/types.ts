// Shapes of the Renewable Buddy API responses the admin dashboard uses.
// Decimals (rates, kWh limits, fees) arrive as strings so no precision is lost.

export type Decimal = string

export interface User {
  id: number
  created_at: string
  name: string
  email: string
  activated: boolean
  version: number
}

export interface Me {
  user: User
  permissions: string[]
}

/** POST /tariff-quote: months priced by the API. */
export interface TariffQuote {
  currency: string
  quotes: { kwh: string; cost: string; group: number | null; zero_fee: boolean }[]
  bills: { bill: string; kwh: string | null }[]
}

export interface PageMetadata {
  current_page?: number
  page_size?: number
  first_page?: number
  last_page?: number
  total_records?: number
}

export interface Paged<T> {
  data: T[]
  metadata: PageMetadata
}

export interface AdminStats {
  users: number
  activated_users: number
  admins: number
  projects: number
  devices: number
  /** Devices seen in the last 15 minutes. */
  devices_online: number
  readings_last_24h: number
  tariff_schemes: number
  signups_last_7_days: number
  /** Projects whose monitoring board sent string readings in the last 30 days. */
  projects_with_board: number
}

export interface AdminUser extends User {
  permissions: string[]
  project_count: number
}

export interface AdminProject {
  id: number
  title: string
  site_type: 'residential' | 'farm'
  created_at: string
  system_kwp: number | null
  owner_id: number
  owner_name: string
  owner_email: string
  tariff_scheme: string | null
  device_count: number
  last_seen_at: string | null
}

export interface TariffTier {
  tier_no: number
  from_kwh: Decimal
  to_kwh: Decimal | null
  rate_per_kwh: Decimal
}

export interface TariffGroup {
  group_no: number
  from_kwh: Decimal
  to_kwh: Decimal | null
  monthly_fee: Decimal
  tiers: TariffTier[]
}

export interface TariffScheme {
  id: number
  title: string
  currency: string
  effective_from: string
  source: string
  /** Duty added to every kWh on top of the energy rate. */
  stamp_per_kwh: string
  /** What a month with no consumption costs; null when the scheme has no such fee. */
  zero_month_fee: string | null
  created_at: string
  version: number
  tiers: TariffTier[]
  groups: TariffGroup[]
}

export interface SeedResult {
  created: string[]
  updated: string[]
  skipped: string[]
}

export interface EnergyDocument {
  id: number
  title: string
  description: string
  storage_url: string
  created_at?: string
  updated_at?: string
  version: number
}
