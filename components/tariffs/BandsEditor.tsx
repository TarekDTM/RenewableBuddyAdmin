'use client'

import { Button, HStack, IconButton, Input, Stack, Table, Text } from '@chakra-ui/react'
import { LuPlus, LuTrash2 } from 'react-icons/lu'
import type { TariffGroup, TariffTier } from '../../network/types'

/**
 * Bands are edited by their upper bound only: each band starts where the one
 * before it ends and the last one has no upper bound, so the list can never
 * have gaps or overlaps (the API rejects those).
 */
export interface Band {
  to: string
  rate: string
}

export interface GroupDraft {
  to: string
  fee: string
  tiers: Band[]
}

export function bandsFromTiers(tiers: TariffTier[]): Band[] {
  if (tiers.length === 0) return [{ to: '', rate: '' }]
  return tiers.map((t) => ({ to: t.to_kwh === null ? '' : String(Number(t.to_kwh)), rate: String(Number(t.rate_per_kwh)) }))
}

export function tiersFromBands(bands: Band[]): TariffTier[] {
  return bands.map((b, i) => ({
    tier_no: i + 1,
    from_kwh: i === 0 ? '0' : bands[i - 1].to.trim(),
    to_kwh: i === bands.length - 1 ? null : b.to.trim(),
    rate_per_kwh: b.rate.trim(),
  }))
}

export function draftsFromGroups(groups: TariffGroup[]): GroupDraft[] {
  if (groups.length === 0) return [{ to: '', fee: '0', tiers: [{ to: '', rate: '' }] }]
  return groups.map((g) => ({
    to: g.to_kwh === null ? '' : String(Number(g.to_kwh)),
    fee: String(Number(g.monthly_fee)),
    tiers: bandsFromTiers(g.tiers),
  }))
}

export function groupsFromDrafts(drafts: GroupDraft[]): TariffGroup[] {
  return drafts.map((g, i) => ({
    group_no: i + 1,
    from_kwh: i === 0 ? '0' : drafts[i - 1].to.trim(),
    to_kwh: i === drafts.length - 1 ? null : g.to.trim(),
    monthly_fee: g.fee.trim() || '0',
    tiers: tiersFromBands(g.tiers),
  }))
}

/** What's wrong with a list of bands, if anything (the API checks again). */
export function bandsProblem(bands: { to: string }[], what: string): string | undefined {
  let previous = 0
  for (let i = 0; i < bands.length - 1; i++) {
    const to = Number(bands[i].to)
    if (bands[i].to.trim() === '' || !Number.isFinite(to)) return `${what} ${i + 1}: enter where it ends (kWh).`
    if (to <= previous) return `${what} ${i + 1}: must end above ${previous} kWh.`
    previous = to
  }
  return undefined
}

/** Editable table of progressive tiers. */
export function BandsEditor({
  bands,
  onChange,
  currency,
  label = 'Tier',
}: {
  bands: Band[]
  onChange: (bands: Band[]) => void
  currency: string
  label?: string
}) {
  const set = (i: number, patch: Partial<Band>) => onChange(bands.map((b, j) => (j === i ? { ...b, ...patch } : b)))
  const add = () => {
    // Close the open last band at a guess, then add a new open band.
    const lastFrom = bands.length > 1 ? Number(bands[bands.length - 2].to) || 0 : 0
    const closed = bands.map((b, i) => (i === bands.length - 1 ? { ...b, to: String(lastFrom + 100) } : b))
    onChange([...closed, { to: '', rate: bands[bands.length - 1]?.rate ?? '' }])
  }
  const remove = (i: number) => {
    const next = bands.filter((_, j) => j !== i)
    if (next.length > 0) next[next.length - 1] = { ...next[next.length - 1], to: '' }
    onChange(next)
  }

  return (
    <Stack gap={2}>
      <Table.Root size="sm" variant="outline">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader w="16">{label}</Table.ColumnHeader>
            <Table.ColumnHeader>From (kWh)</Table.ColumnHeader>
            <Table.ColumnHeader>To (kWh)</Table.ColumnHeader>
            <Table.ColumnHeader>Rate ({currency}/kWh)</Table.ColumnHeader>
            <Table.ColumnHeader w="10" />
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {bands.map((b, i) => {
            const last = i === bands.length - 1
            return (
              <Table.Row key={i}>
                <Table.Cell>{i + 1}</Table.Cell>
                <Table.Cell color="fg.muted">{i === 0 ? '0' : bands[i - 1].to || '?'}</Table.Cell>
                <Table.Cell>
                  {last ? (
                    <Text color="fg.muted">no limit</Text>
                  ) : (
                    <Input size="xs" type="number" min={0} step="any" value={b.to} onChange={(e) => set(i, { to: e.target.value })} />
                  )}
                </Table.Cell>
                <Table.Cell>
                  <Input
                    size="xs"
                    type="number"
                    min={0}
                    step="0.0001"
                    value={b.rate}
                    onChange={(e) => set(i, { rate: e.target.value })}
                  />
                </Table.Cell>
                <Table.Cell>
                  <IconButton
                    size="xs"
                    variant="ghost"
                    aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}
                    disabled={bands.length === 1}
                    onClick={() => remove(i)}
                  >
                    <LuTrash2 />
                  </IconButton>
                </Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>
      <HStack>
        <Button size="xs" variant="outline" onClick={add} disabled={bands.length >= 20}>
          <LuPlus /> Add {label.toLowerCase()}
        </Button>
      </HStack>
    </Stack>
  )
}
