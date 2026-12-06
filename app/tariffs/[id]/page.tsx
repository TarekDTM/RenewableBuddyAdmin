'use client'

import { useMemo, useState } from 'react'
import NextLink from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  Button,
  Card,
  Field,
  Heading,
  HStack,
  IconButton,
  Input,
  SegmentGroup,
  SimpleGrid,
  Skeleton,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react'
import { LuPlus, LuTrash2 } from 'react-icons/lu'
import AdminShell from '@/components/layout/AdminShell'
import MetaForm from '@/components/tariffs/MetaForm'
import {
  bandsFromTiers,
  BandsEditor,
  bandsProblem,
  draftsFromGroups,
  groupsFromDrafts,
  tiersFromBands,
  type Band,
  type GroupDraft,
} from '@/components/tariffs/BandsEditor'
import FormAlert from '@/components/ui/FormAlert'
import { ConfirmButton } from '@/components/ui/bits'
import { toaster } from '@/components/ui/toaster'
import {
  type QuoteTariff,
  useDeleteTariff,
  useReplaceGroups,
  useReplaceTiers,
  useTariff,
  useTariffQuote,
  useUpdateTariff,
} from '@/hooks/api'
import { money } from '@/lib/tariff'
import { useDebounced } from '@/hooks/useDebounced'
import { ApiError, errorMessage } from '@/network/responses'
import type { TariffScheme } from '@/network/types'

export default function TariffPage() {
  const id = Number(useParams<{ id: string }>().id)
  const tariff = useTariff(id)
  return (
    <AdminShell title={tariff.data?.title ?? 'Tariff scheme'}>
      {tariff.isPending ? (
        <Skeleton h="96" />
      ) : tariff.error ? (
        <Stack align="start">
          <FormAlert status="error">
            {tariff.error instanceof ApiError && tariff.error.status === 404
              ? 'There is no such tariff scheme.'
              : errorMessage(tariff.error)}
          </FormAlert>
          <Button asChild variant="outline">
            <NextLink href="/tariffs">Back to tariffs</NextLink>
          </Button>
        </Stack>
      ) : (
        <TariffEditor key={tariff.data.id} scheme={tariff.data} />
      )}
    </AdminShell>
  )
}

function TariffEditor({ scheme }: { scheme: TariffScheme }) {
  const router = useRouter()
  const update = useUpdateTariff(scheme.id)
  const replaceTiers = useReplaceTiers(scheme.id)
  const replaceGroups = useReplaceGroups(scheme.id)
  const remove = useDeleteTariff()

  const [mode, setMode] = useState<'tiered' | 'grouped'>(scheme.groups.length > 0 ? 'grouped' : 'tiered')
  const [tiers, setTiers] = useState<Band[]>(() => bandsFromTiers(scheme.tiers))
  const [groups, setGroups] = useState<GroupDraft[]>(() => draftsFromGroups(scheme.groups))
  const [saving, setSaving] = useState(false)
  const [rateError, setRateError] = useState<string>()

  const problem = useMemo(() => {
    if (mode === 'tiered') return bandsProblem(tiers, 'Tier')
    const g = bandsProblem(groups, 'Group')
    if (g) return g
    for (const [i, group] of groups.entries()) {
      const t = bandsProblem(group.tiers, `Group ${i + 1}, tier`)
      if (t) return t
    }
    return undefined
  }, [mode, tiers, groups])

  // The draft as the API would store it, for the price preview.
  const draft = useMemo(
    () =>
      ({
        ...(mode === 'tiered'
          ? { tiers: tiersFromBands(tiers), groups: [] }
          : { tiers: [], groups: groupsFromDrafts(groups) }),
        stamp_per_kwh: scheme.stamp_per_kwh,
        zero_month_fee: scheme.zero_month_fee,
      }),
    [mode, tiers, groups, scheme.stamp_per_kwh, scheme.zero_month_fee],
  )

  const saveRates = async () => {
    setRateError(undefined)
    setSaving(true)
    try {
      if (mode === 'tiered') {
        await replaceTiers.mutateAsync(tiersFromBands(tiers))
        // Groups take precedence over tiers, so drop them to switch to tiers.
        if (scheme.groups.length > 0) await replaceGroups.mutateAsync([])
      } else {
        await replaceGroups.mutateAsync(groupsFromDrafts(groups))
      }
      toaster.success({ title: 'Rates saved' })
    } catch (e) {
      setRateError(errorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const setGroup = (i: number, patch: Partial<GroupDraft>) =>
    setGroups((gs) => gs.map((g, j) => (j === i ? { ...g, ...patch } : g)))
  const addGroup = () =>
    setGroups((gs) => {
      const prevTo = gs.length > 1 ? Number(gs[gs.length - 2].to) || 0 : 0
      const closed = gs.map((g, i) => (i === gs.length - 1 ? { ...g, to: String(prevTo + 100) } : g))
      const last = gs[gs.length - 1]
      return [...closed, { to: '', fee: last?.fee ?? '0', tiers: last ? last.tiers.map((t) => ({ ...t })) : [{ to: '', rate: '' }] }]
    })
  const removeGroup = (i: number) =>
    setGroups((gs) => {
      const next = gs.filter((_, j) => j !== i)
      if (next.length > 0) next[next.length - 1] = { ...next[next.length - 1], to: '' }
      return next
    })

  const metaErrors = update.error instanceof ApiError ? update.error.fieldErrors : {}

  return (
    <Stack gap={6}>
      <Card.Root variant="outline">
        <Card.Header>
          <Heading size="md">Details</Heading>
        </Card.Header>
        <Card.Body gap={3}>
          <MetaForm
            initial={{
              title: scheme.title,
              currency: scheme.currency,
              effective_from: scheme.effective_from,
              source: scheme.source ?? '',
              stamp_per_kwh: scheme.stamp_per_kwh ?? '0',
              zero_month_fee: scheme.zero_month_fee ?? null,
            }}
            submitLabel="Save details"
            saving={update.isPending}
            fieldErrors={metaErrors}
            onSubmit={(meta) =>
              update.mutate({ ...meta, version: scheme.version }, { onSuccess: () => toaster.success({ title: 'Details saved' }) })
            }
          />
          <FormAlert status="error">
            {update.error instanceof ApiError && update.error.status === 409
              ? 'Someone else changed this scheme. Reload and try again.'
              : update.error && Object.keys(metaErrors).length === 0
                ? errorMessage(update.error)
                : undefined}
          </FormAlert>
        </Card.Body>
      </Card.Root>

      <Card.Root variant="outline">
        <Card.Header>
          <Stack gap={3}>
            <Heading size="md">Rates</Heading>
            <SegmentGroup.Root
              value={mode}
              onValueChange={(d) => setMode(d.value as 'tiered' | 'grouped')}
              alignSelf="start"
            >
              <SegmentGroup.Indicator />
              <SegmentGroup.Items
                items={[
                  { value: 'tiered', label: 'Progressive tiers' },
                  { value: 'grouped', label: 'Consumption groups' },
                ]}
              />
            </SegmentGroup.Root>
            <Text fontSize="sm" color="fg.muted">
              {mode === 'tiered'
                ? 'Each band of the month’s use is charged at its own rate, e.g. the first 50 kWh at one price and the rest at another.'
                : 'The month’s total picks one group; the whole month is then priced with that group’s own tiers, starting from 0, plus its monthly fee. This is how EgyptERA prices residential use.'}
            </Text>
          </Stack>
        </Card.Header>
        <Card.Body gap={5}>
          {mode === 'tiered' ? (
            <BandsEditor bands={tiers} onChange={setTiers} currency={scheme.currency} />
          ) : (
            <Stack gap={4}>
              {groups.map((g, i) => {
                const last = i === groups.length - 1
                return (
                  <Card.Root key={i} variant="subtle">
                    <Card.Body gap={3}>
                      <HStack gap={4} align="end" flexWrap="wrap">
                        <Text fontWeight="semibold" minW="20">
                          Group {i + 1}
                        </Text>
                        <Field.Root w="auto">
                          <Field.Label>Month&apos;s use from (kWh)</Field.Label>
                          <Input size="sm" w="28" value={i === 0 ? '0' : groups[i - 1].to || '?'} readOnly disabled />
                        </Field.Root>
                        <Field.Root w="auto">
                          <Field.Label>to (kWh)</Field.Label>
                          {last ? (
                            <Input size="sm" w="28" value="no limit" readOnly disabled />
                          ) : (
                            <Input
                              size="sm"
                              w="28"
                              type="number"
                              min={0}
                              step="any"
                              value={g.to}
                              onChange={(e) => setGroup(i, { to: e.target.value })}
                            />
                          )}
                        </Field.Root>
                        <Field.Root w="auto">
                          <Field.Label>Monthly fee ({scheme.currency})</Field.Label>
                          <Input
                            size="sm"
                            w="28"
                            type="number"
                            min={0}
                            step="0.01"
                            value={g.fee}
                            onChange={(e) => setGroup(i, { fee: e.target.value })}
                          />
                        </Field.Root>
                        <IconButton
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove group ${i + 1}`}
                          disabled={groups.length === 1}
                          onClick={() => removeGroup(i)}
                        >
                          <LuTrash2 />
                        </IconButton>
                      </HStack>
                      <BandsEditor bands={g.tiers} onChange={(t) => setGroup(i, { tiers: t })} currency={scheme.currency} />
                    </Card.Body>
                  </Card.Root>
                )
              })}
              <Button size="sm" variant="outline" alignSelf="start" onClick={addGroup} disabled={groups.length >= 20}>
                <LuPlus /> Add group
              </Button>
            </Stack>
          )}

          {problem && (
            <Text fontSize="sm" color="fg.error">
              {problem}
            </Text>
          )}
          <FormAlert status="error">{rateError}</FormAlert>
          <Button alignSelf="start" colorPalette="brand" onClick={saveRates} loading={saving} disabled={Boolean(problem)}>
            Save rates
          </Button>
          {problem ? null : <PricePreview scheme={draft} currency={scheme.currency} />}
        </Card.Body>
      </Card.Root>

      <Card.Root variant="outline" borderColor="red.muted">
        <Card.Body gap={3}>
          <Heading size="sm">Delete scheme</Heading>
          <Text fontSize="sm" color="fg.muted">
            A scheme that projects use can&apos;t be deleted; move those projects to another tariff first.
          </Text>
          <ConfirmButton
            alignSelf="start"
            confirmLabel={`Delete ${scheme.title}`}
            loading={remove.isPending}
            onConfirm={() =>
              remove.mutate(scheme.id, {
                onSuccess: () => {
                  toaster.success({ title: 'Scheme deleted' })
                  router.replace('/tariffs')
                },
              })
            }
          >
            Delete scheme
          </ConfirmButton>
          <FormAlert status="error">{remove.error ? errorMessage(remove.error) : undefined}</FormAlert>
        </Card.Body>
      </Card.Root>
    </Stack>
  )
}

const SAMPLES = [0, 50, 100, 200, 350, 650, 1000, 1500]

/**
 * Monthly bills under the draft rates and the saved stamp and zero fee,
 * priced by the API (POST /tariff-quote) once the rates stop changing.
 */
function PricePreview({
  scheme,
  currency,
}: {
  scheme: Pick<TariffScheme, 'tiers' | 'groups' | 'stamp_per_kwh' | 'zero_month_fee'>
  currency: string
}) {
  const [custom, setCustom] = useState('300')
  const rows = [...new Set([...SAMPLES, Number(custom)].filter((k) => Number.isFinite(k) && k >= 0))].sort((a, b) => a - b)
  const valid = scheme.tiers.every((t) => t.rate_per_kwh !== '') && scheme.groups.every((g) => g.tiers.every((t) => t.rate_per_kwh !== ''))
  // Debounced as JSON, which compares by value, so typing settles first.
  const draft = useDebounced(valid ? JSON.stringify({ scheme: { ...scheme, currency } }) : '', 300)
  const kwh = useDebounced(rows.join(','), 300)
  const quote = useTariffQuote(
    draft ? (JSON.parse(draft) as QuoteTariff) : null,
    kwh ? kwh.split(',').map(Number) : [],
  )
  if (!valid) return null
  return (
    <Stack gap={2}>
      <HStack justify="space-between" align="end">
        <Text fontWeight="semibold">Bill preview (unsaved rates)</Text>
        <Field.Root w="auto">
          <Field.Label fontSize="xs">Try a month (kWh)</Field.Label>
          <Input size="xs" w="28" type="number" min={0} value={custom} onChange={(e) => setCustom(e.target.value)} />
        </Field.Root>
      </HStack>
      <FormAlert status="error">{quote.error ? errorMessage(quote.error) : undefined}</FormAlert>
      {quote.isPending ? (
        <Skeleton h="40" />
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2 }} opacity={quote.isFetching ? 0.6 : 1}>
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Month&apos;s use</Table.ColumnHeader>
                {scheme.groups.length > 0 && <Table.ColumnHeader>Group</Table.ColumnHeader>}
                <Table.ColumnHeader textAlign="end">Bill</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Per kWh</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {quote.data?.quotes.map((q) => {
                const kwh = Number(q.kwh)
                const cost = Number(q.cost)
                return (
                  <Table.Row key={q.kwh} fontWeight={kwh === Number(custom) ? 'semibold' : undefined}>
                    <Table.Cell>{kwh} kWh</Table.Cell>
                    {scheme.groups.length > 0 && <Table.Cell>{q.zero_fee ? 'zero fee' : q.group}</Table.Cell>}
                    <Table.Cell textAlign="end">{money(cost, currency)}</Table.Cell>
                    <Table.Cell textAlign="end">{kwh > 0 ? (cost / kwh).toFixed(3) : '—'}</Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Root>
        </SimpleGrid>
      )}
    </Stack>
  )
}
