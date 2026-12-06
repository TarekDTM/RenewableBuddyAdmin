import type { TariffScheme, TariffTier } from '../network/types'

/** Cost of `kwh` under progressive tiers: each band is priced at its own rate. */
export function tieredCost(tiers: TariffTier[], kwh: number): number {
  let total = 0
  for (const tier of tiers) {
    const from = Number(tier.from_kwh)
    if (kwh <= from) continue
    const to = tier.to_kwh === null ? Infinity : Number(tier.to_kwh)
    total += (Math.min(kwh, to) - from) * Number(tier.rate_per_kwh)
  }
  return total
}

/**
 * A month's bill for `kwh`, by the API's rule: with consumption groups, the
 * group the month falls in prices the whole month with its own tiers and
 * adds its monthly fee; otherwise the progressive tiers. The stamp is added
 * on every kWh, and a month with no consumption costs the zero-consumption
 * fee when the scheme has one (`zero` is then true).
 */
export function schemeCost(
  scheme: Pick<TariffScheme, 'tiers' | 'groups'> & Partial<Pick<TariffScheme, 'stamp_per_kwh' | 'zero_month_fee'>>,
  kwh: number,
): { cost: number; group?: number; zero?: boolean } {
  if (!(kwh > 0) && scheme.zero_month_fee != null && scheme.zero_month_fee !== '') {
    return { cost: Number(scheme.zero_month_fee), zero: true }
  }
  const stamp = kwh > 0 ? Number(scheme.stamp_per_kwh || 0) * kwh : 0
  const groups = scheme.groups ?? []
  if (groups.length > 0) {
    const group = groups.find((g) => g.to_kwh === null || kwh <= Number(g.to_kwh)) ?? groups[groups.length - 1]
    return { cost: tieredCost(group.tiers, kwh) + Number(group.monthly_fee) + stamp, group: group.group_no }
  }
  return { cost: tieredCost(scheme.tiers, kwh) + stamp }
}

export function kindOf(scheme: Pick<TariffScheme, 'tiers' | 'groups'>): 'grouped' | 'tiered' | 'empty' {
  if ((scheme.groups ?? []).length > 0) return 'grouped'
  if (scheme.tiers.length > 0) return 'tiered'
  return 'empty'
}

export function money(value: number, currency: string): string {
  return `${value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`
}

export function range(from: string, to: string | null): string {
  return to === null ? `${Number(from)}+ kWh` : `${Number(from)}–${Number(to)} kWh`
}
