import type { TariffGroup, TariffScheme, TariffTier } from '@/network/types'

// The official EgyptERA April 2026 schemes, as the API seeds them
// (internal/data/tariffseed.go), for checking the dashboard's previews.

const tier = (no: number, from: number, to: number | null, rate: number): TariffTier => ({
  tier_no: no,
  from_kwh: String(from),
  to_kwh: to === null ? null : String(to),
  rate_per_kwh: String(rate),
})

const group = (no: number, from: number, to: number | null, fee: number, ...tiers: TariffTier[]): TariffGroup => ({
  group_no: no,
  from_kwh: String(from),
  to_kwh: to === null ? null : String(to),
  monthly_fee: String(fee),
  tiers,
})

const scheme = (groups: TariffGroup[], extra: Partial<TariffScheme> = {}): TariffScheme => ({
  id: 1,
  title: 'test',
  currency: 'EGP',
  effective_from: '2026-04-01',
  created_at: '2026-04-01T00:00:00Z',
  version: 1,
  source: '',
  stamp_per_kwh: '0',
  zero_month_fee: null,
  tiers: [],
  groups,
  ...extra,
})

const residentialMid = [tier(1, 0, 200, 0.95), tier(2, 200, 350, 1.55), tier(3, 350, null, 1.95)]
const commercialMid = [tier(1, 0, 600, 2.64), tier(2, 600, null, 2.74)]

export const residential = scheme(
  [
    group(1, 0, 50, 1, tier(1, 0, null, 0.68)),
    group(2, 50, 100, 2, tier(1, 0, 50, 0.68), tier(2, 50, null, 0.78)),
    group(3, 100, 200, 6, ...residentialMid),
    group(4, 200, 350, 11, ...residentialMid),
    group(5, 350, 650, 15, ...residentialMid),
    group(6, 650, 1000, 25, tier(1, 0, null, 2.1)),
    group(7, 1000, null, 40, tier(1, 0, null, 2.58)),
  ],
  { stamp_per_kwh: '0', zero_month_fee: '9' },
)

export const commercial = scheme(
  [
    group(1, 0, 100, 5, tier(1, 0, null, 1.62)),
    group(2, 100, 250, 15, tier(1, 0, null, 2.16)),
    group(3, 250, 600, 20, ...commercialMid),
    group(4, 600, 1000, 25, ...commercialMid),
    group(5, 1000, null, 40, tier(1, 0, null, 2.79)),
  ],
  { stamp_per_kwh: '0.03', zero_month_fee: '9' },
)

export const progressive = scheme([], {
  tiers: [tier(1, 0, 100, 1), tier(2, 100, null, 2)],
})
