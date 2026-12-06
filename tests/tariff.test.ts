import { describe, expect, it } from 'vitest'
import { kindOf, range, schemeCost } from '@/lib/tariff'
import { commercial, progressive, residential } from './tariffs'

// The same hand-worked bills the API's Go tests check.
describe('schemeCost', () => {
  it.each([
    [40, 28.2, 1],
    [100, 75, 2],
    [150, 148.5, 3],
    [300, 356, 4],
    [700, 1495, 6],
    [1200, 3136, 7],
  ])('prices %d kWh of residential use at %d EGP in group %d', (kwh, bill, group) => {
    const result = schemeCost(residential, kwh)
    expect(result.cost).toBeCloseTo(bill, 6)
    expect(result.group).toBe(group)
  })

  it('charges the zero-consumption fee for an empty month', () => {
    expect(schemeCost(residential, 0)).toEqual({ cost: 9, zero: true })
  })

  it('falls back to the first group without a zero fee', () => {
    expect(schemeCost({ ...residential, zero_month_fee: null }, 0)).toEqual({ cost: 1, group: 1 })
    expect(schemeCost({ ...residential, zero_month_fee: '' as unknown as null }, 0).cost).toBe(1)
  })

  it('adds the stamp on every kWh', () => {
    expect(schemeCost(commercial, 800).cost).toBeCloseTo(2181, 6)
    expect(schemeCost(commercial, 2000).cost).toBeCloseTo(5680, 6)
  })

  it('prices a scheme without groups progressively', () => {
    expect(schemeCost(progressive, 250)).toEqual({ cost: 400 })
  })
})

describe('helpers', () => {
  it('tells the pricing kind', () => {
    expect(kindOf(residential)).toBe('grouped')
    expect(kindOf(progressive)).toBe('tiered')
    expect(kindOf({ tiers: [], groups: [] })).toBe('empty')
  })

  it('formats ranges', () => {
    expect(range('0', '50')).toBe('0–50 kWh')
    expect(range('1000', null)).toBe('1000+ kWh')
  })
})
