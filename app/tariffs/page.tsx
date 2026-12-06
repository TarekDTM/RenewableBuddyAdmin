'use client'

import NextLink from 'next/link'
import { Badge, Button, Link, Skeleton, Stack, Table, Text } from '@chakra-ui/react'
import { LuPlus } from 'react-icons/lu'
import AdminShell from '@/components/layout/AdminShell'
import SeedTariffs from '@/components/SeedTariffs'
import FormAlert from '@/components/ui/FormAlert'
import { useTariffQuote, useTariffs } from '@/hooks/api'
import { kindOf, money } from '@/lib/tariff'
import type { TariffScheme } from '@/network/types'
import { errorMessage } from '@/network/responses'

const KIND = {
  grouped: { label: 'Consumption groups', palette: 'purple' },
  tiered: { label: 'Progressive tiers', palette: 'blue' },
  empty: { label: 'No rates yet', palette: 'red' },
} as const

export default function TariffsPage() {
  return (
    <AdminShell
      title="Tariffs"
      actions={
        <Button asChild colorPalette="brand">
          <NextLink href="/tariffs/new">
            <LuPlus /> New scheme
          </NextLink>
        </Button>
      }
    >
      <Tariffs />
    </AdminShell>
  )
}

function Tariffs() {
  const tariffs = useTariffs()
  return (
    <Stack gap={6}>
      <FormAlert status="error">{tariffs.error ? errorMessage(tariffs.error) : undefined}</FormAlert>
      {tariffs.isPending ? (
        <Skeleton h="48" />
      ) : tariffs.data && tariffs.data.length === 0 ? (
        <Text color="fg.muted">No tariff schemes yet. Seed the official ones below or create one.</Text>
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="lg" bg="bg">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Scheme</Table.ColumnHeader>
                <Table.ColumnHeader>Pricing</Table.ColumnHeader>
                <Table.ColumnHeader>Effective from</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Bill for 300 kWh</Table.ColumnHeader>
                <Table.ColumnHeader>Source</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {tariffs.data?.map((s) => {
                const kind = kindOf(s)
                return (
                  <Table.Row key={s.id}>
                    <Table.Cell>
                      <Link asChild fontWeight="medium" color="brand.fg">
                        <NextLink href={`/tariffs/${s.id}`}>{s.title}</NextLink>
                      </Link>
                    </Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={KIND[kind].palette}>
                        {KIND[kind].label}
                        {kind === 'grouped' ? ` · ${s.groups.length}` : kind === 'tiered' ? ` · ${s.tiers.length}` : ''}
                      </Badge>
                    </Table.Cell>
                    <Table.Cell>{s.effective_from}</Table.Cell>
                    <Table.Cell textAlign="end">{kind === 'empty' ? '—' : <Bill300 scheme={s} />}</Table.Cell>
                    <Table.Cell maxW="xs" truncate>
                      {s.source ? (
                        /^https?:\/\//.test(s.source) ? (
                          <Link href={s.source} target="_blank" rel="noreferrer" color="fg.muted">
                            {s.source}
                          </Link>
                        ) : (
                          s.source
                        )
                      ) : (
                        <Text as="span" color="fg.muted">
                          —
                        </Text>
                      )}
                    </Table.Cell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
      <SeedTariffs />
    </Stack>
  )
}

const KWH_300 = [300]

/** The bill for a 300 kWh month under a saved scheme, priced by the API. */
function Bill300({ scheme }: { scheme: TariffScheme }) {
  const quote = useTariffQuote({ scheme_id: scheme.id }, KWH_300)
  const cost = quote.data?.quotes[0]?.cost
  if (quote.isPending) return <Skeleton h="4" w="20" display="inline-block" />
  return <>{cost === undefined ? '—' : money(Number(cost), scheme.currency)}</>
}
