'use client'

import { useState } from 'react'
import NextLink from 'next/link'
import { Badge, HStack, Input, Link, Skeleton, Stack, Table, Text } from '@chakra-ui/react'
import AdminShell from '@/components/layout/AdminShell'
import FormAlert from '@/components/ui/FormAlert'
import { formatDate, Pager } from '@/components/ui/bits'
import { ADMIN_PERMISSION, useUsers } from '@/hooks/api'
import { useDebounced } from '@/hooks/useDebounced'
import { errorMessage } from '@/network/responses'

export default function UsersPage() {
  return (
    <AdminShell title="Users">
      <Users />
    </AdminShell>
  )
}

function Users() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = useDebounced(search.trim(), 300)
  const users = useUsers(query, page)

  return (
    <Stack gap={4}>
      <Input
        maxW="sm"
        placeholder="Search by name or email"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          setPage(1)
        }}
      />
      <FormAlert status="error">{users.error ? errorMessage(users.error) : undefined}</FormAlert>
      {users.isPending ? (
        <Skeleton h="64" />
      ) : users.data && users.data.data.length === 0 ? (
        <Text color="fg.muted">No users match.</Text>
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="lg" bg="bg">
          <Table.Root size="sm" interactive>
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Name</Table.ColumnHeader>
                <Table.ColumnHeader>Email</Table.ColumnHeader>
                <Table.ColumnHeader>Status</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">Projects</Table.ColumnHeader>
                <Table.ColumnHeader>Joined</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {users.data?.data.map((u) => (
                <Table.Row key={u.id}>
                  <Table.Cell>
                    <Link asChild fontWeight="medium" color="brand.fg">
                      <NextLink href={`/users/${u.id}`}>{u.name}</NextLink>
                    </Link>
                  </Table.Cell>
                  <Table.Cell>{u.email}</Table.Cell>
                  <Table.Cell>
                    <HStack gap={1}>
                      <Badge colorPalette={u.activated ? 'green' : 'orange'}>{u.activated ? 'Active' : 'Not activated'}</Badge>
                      {u.permissions.includes(ADMIN_PERMISSION) && <Badge colorPalette="purple">Admin</Badge>}
                    </HStack>
                  </Table.Cell>
                  <Table.Cell textAlign="end">
                    {u.project_count > 0 ? (
                      <Link asChild color="brand.fg">
                        <NextLink href={`/projects?owner=${u.id}`}>{u.project_count}</NextLink>
                      </Link>
                    ) : (
                      0
                    )}
                  </Table.Cell>
                  <Table.Cell>{formatDate(u.created_at)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
      <Pager meta={users.data?.metadata} page={page} onPage={setPage} />
    </Stack>
  )
}
