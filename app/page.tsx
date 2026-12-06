'use client'

import { SimpleGrid, Skeleton, Stack } from '@chakra-ui/react'
import AdminShell from '@/components/layout/AdminShell'
import SeedTariffs from '@/components/SeedTariffs'
import FormAlert from '@/components/ui/FormAlert'
import { StatTile } from '@/components/ui/bits'
import { useStats } from '@/hooks/api'
import { errorMessage } from '@/network/responses'

export default function OverviewPage() {
  return (
    <AdminShell title="Overview">
      <Overview />
    </AdminShell>
  )
}

function Overview() {
  const stats = useStats()
  if (stats.error) return <FormAlert status="error">{errorMessage(stats.error)}</FormAlert>
  const s = stats.data
  return (
    <Stack gap={8}>
      {!s ? (
        <SimpleGrid columns={{ base: 2, md: 3, lg: 5 }} gap={4}>
          {Array.from({ length: 10 }, (_, i) => (
            <Skeleton key={i} h="24" rounded="lg" />
          ))}
        </SimpleGrid>
      ) : (
        <SimpleGrid columns={{ base: 2, md: 3, lg: 5 }} gap={4}>
          <StatTile label="Users" value={s.users} help={`${s.activated_users} activated`} />
          <StatTile label="New users" value={s.signups_last_7_days} help="last 7 days" />
          <StatTile label="Admins" value={s.admins} />
          <StatTile label="Projects" value={s.projects} />
          <StatTile label="With a monitoring board" value={s.projects_with_board} help="string readings, last 30 days" />
          <StatTile label="Devices" value={s.devices} />
          <StatTile label="Devices online" value={s.devices_online} help="seen in the last 15 minutes" />
          <StatTile label="Readings" value={s.readings_last_24h.toLocaleString('en-GB')} help="last 24 hours" />
          <StatTile label="Tariff schemes" value={s.tariff_schemes} />
        </SimpleGrid>
      )}
      <SeedTariffs />
    </Stack>
  )
}
