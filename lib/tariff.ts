import type { TariffScheme } from '../network/types'

// Pricing is the API's job (POST /tariff-quote); these only describe schemes.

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
