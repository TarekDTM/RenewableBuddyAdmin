'use client'

import { Suspense, useState } from 'react'
import NextLink from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Badge, Button, HStack, Input, Link, Skeleton, Stack, Table, Text } from '@chakra-ui/react'
import AdminShell from '@/components/layout/AdminShell'
import FormAlert from '@/components/ui/FormAlert'
import { ConfirmButton, formatDate, Pager } from '@/components/ui/bits'
import { toaster } from '@/components/ui/toaster'
import { useDeleteProject, useProjects } from '@/hooks/api'
import { useDebounced } from '@/hooks/useDebounced'
import { errorMessage } from '@/network/responses'

export default function ProjectsPage() {
  return (
    <AdminShell title="Projects">
      <Suspense>
        <Projects />
      </Suspense>
    </AdminShell>
  )
}

function Projects() {
  const router = useRouter()
  const ownerId = Number(useSearchParams().get('owner')) || 0
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = useDebounced(search.trim(), 300)
  const projects = useProjects(query, ownerId, page)
  const remove = useDeleteProject()
  const ownerName = ownerId ? projects.data?.data[0]?.owner_name : undefined

  return (
    <Stack gap={4}>
      <HStack gap={3} flexWrap="wrap">
        <Input
          maxW="sm"
          placeholder="Search by title or owner email"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
        {ownerId > 0 && (
          <Button size="sm" variant="subtle" onClick={() => router.replace('/projects')}>
            Owner: {ownerName ?? `#${ownerId}`} ✕
          </Button>
        )}
      </HStack>
      <FormAlert status="error">
        {projects.error ? errorMessage(projects.error) : remove.error ? errorMessage(remove.error) : undefined}
      </FormAlert>
      {projects.isPending ? (
        <Skeleton h="64" />
      ) : projects.data && projects.data.data.length === 0 ? (
        <Text color="fg.muted">No projects match.</Text>
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="lg" bg="bg">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Project</Table.ColumnHeader>
                <Table.ColumnHeader>Owner</Table.ColumnHeader>
                <Table.ColumnHeader>Tariff</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">kWp</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Devices</Table.ColumnHeader>
                <Table.ColumnHeader>Last reading</Table.ColumnHeader>
                <Table.ColumnHeader>Created</Table.ColumnHeader>
                <Table.ColumnHeader />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {projects.data?.data.map((p) => (
                <Table.Row key={p.id}>
                  <Table.Cell>
                    <HStack gap={2}>
                      <Text fontWeight="medium">{p.title}</Text>
                      <Badge size="sm">{p.site_type === 'farm' ? 'Farm' : 'Home'}</Badge>
                    </HStack>
                  </Table.Cell>
                  <Table.Cell>
                    <Link asChild color="brand.fg">
                      <NextLink href={`/users/${p.owner_id}`}>{p.owner_name}</NextLink>
                    </Link>
                    <Text fontSize="xs" color="fg.muted">
                      {p.owner_email}
                    </Text>
                  </Table.Cell>
                  <Table.Cell>{p.tariff_scheme ?? <Text as="span" color="fg.muted">Flat rate</Text>}</Table.Cell>
                  <Table.Cell textAlign="end">{p.system_kwp ?? '—'}</Table.Cell>
                  <Table.Cell textAlign="end">{p.device_count}</Table.Cell>
                  <Table.Cell>{formatDate(p.last_seen_at)}</Table.Cell>
                  <Table.Cell>{formatDate(p.created_at)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    <ConfirmButton
                      size="xs"
                      confirmLabel="Delete with devices and readings"
                      loading={remove.isPending && remove.variables === p.id}
                      onConfirm={() =>
                        remove.mutate(p.id, { onSuccess: () => toaster.success({ title: `Deleted ${p.title}` }) })
                      }
                    >
                      Delete
                    </ConfirmButton>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
      <Pager meta={projects.data?.metadata} page={page} onPage={setPage} />
    </Stack>
  )
}
