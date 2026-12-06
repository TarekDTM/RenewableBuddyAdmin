import { describe, expect, it } from 'vitest'
import { kindOf, money, range } from '@/lib/tariff'

// Pricing is the API's job now (POST /tariff-quote; tested in Go).
describe('helpers', () => {
  const tier = { tier_no: 1, from_kwh: '0', to_kwh: null, rate_per_kwh: '1' }

  it('tells the pricing kind', () => {
    expect(kindOf({ tiers: [], groups: [{ group_no: 1, from_kwh: '0', to_kwh: null, monthly_fee: '1', tiers: [tier] }] })).toBe('grouped')
    expect(kindOf({ tiers: [tier], groups: [] })).toBe('tiered')
    expect(kindOf({ tiers: [], groups: [] })).toBe('empty')
  })

  it('formats ranges and money', () => {
    expect(range('0', '50')).toBe('0–50 kWh')
    expect(range('1000', null)).toBe('1000+ kWh')
    expect(money(356, 'EGP')).toBe('356.00 EGP')
  })
})
