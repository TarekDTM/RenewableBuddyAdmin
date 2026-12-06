'use client'

import { useState } from 'react'
import NextLink from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  Badge,
  Button,
  Card,
  Checkbox,
  DataList,
  Field,
  Heading,
  HStack,
  Input,
  Link,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react'
import AdminShell from '@/components/layout/AdminShell'
import FormAlert from '@/components/ui/FormAlert'
import { ConfirmButton, formatDate } from '@/components/ui/bits'
import { toaster } from '@/components/ui/toaster'
import {
  ADMIN_PERMISSION,
  useDeleteUser,
  useMe,
  usePermissions,
  useSetPermissions,
  useUpdateUser,
  useUser,
} from '@/hooks/api'
import { ApiError, errorMessage } from '@/network/responses'
import type { AdminUser } from '@/network/types'

const PERMISSION_HELP: Record<string, string> = {
  'admin:access': 'Use this dashboard and the /v1/admin API',
  'tariffs:write': 'Create, edit and delete tariff schemes',
  'edocs:read': 'Read energy documents',
  'edocs:write': 'Create, edit and delete energy documents',
  'metrics:read': 'Read the API metrics at /debug/vars',
}

export default function UserPage() {
  const id = Number(useParams<{ id: string }>().id)
  return (
    <AdminShell title="User">
      <UserDetails id={id} />
    </AdminShell>
  )
}

function UserDetails({ id }: { id: number }) {
  const user = useUser(id)
  if (user.isPending) return <Skeleton h="64" />
  if (user.error) {
    return (
      <Stack align="start">
        <FormAlert status="error">
          {user.error instanceof ApiError && user.error.status === 404 ? 'There is no such user.' : errorMessage(user.error)}
        </FormAlert>
        <Button asChild variant="outline">
          <NextLink href="/users">Back to users</NextLink>
        </Button>
      </Stack>
    )
  }
  // Keyed by version so the forms reset to the saved values after each change.
  return <UserEditor key={user.data.version + user.data.permissions.join()} user={user.data} />
}

function UserEditor({ user }: { user: AdminUser }) {
  const me = useMe()
  const router = useRouter()
  const isMe = me.data?.user.id === user.id
  const update = useUpdateUser(user.id)
  const setPermissions = useSetPermissions(user.id)
  const remove = useDeleteUser()
  const catalogue = usePermissions()

  const [name, setName] = useState(user.name)
  const [granted, setGranted] = useState<string[]>(user.permissions)

  const conflict = (e: unknown) =>
    e instanceof ApiError && e.status === 409 ? 'Someone else changed this user. Reload and try again.' : errorMessage(e)

  const toggle = (code: string, on: boolean) =>
    setGranted((g) => (on ? [...new Set([...g, code])] : g.filter((c) => c !== code)))
  const permissionsChanged = [...granted].sort().join() !== [...user.permissions].sort().join()

  return (
    <Stack gap={6}>
      <HStack gap={3}>
        <Heading size="lg">{user.name}</Heading>
        <Badge colorPalette={user.activated ? 'green' : 'orange'}>{user.activated ? 'Active' : 'Not activated'}</Badge>
        {user.permissions.includes(ADMIN_PERMISSION) && <Badge colorPalette="purple">Admin</Badge>}
        {isMe && <Badge>You</Badge>}
      </HStack>

      <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6} alignItems="start">
        <Card.Root variant="outline">
          <Card.Header>
            <Heading size="md">Account</Heading>
          </Card.Header>
          <Card.Body gap={5}>
            <DataList.Root orientation="horizontal">
              <DataList.Item>
                <DataList.ItemLabel>Email</DataList.ItemLabel>
                <DataList.ItemValue>{user.email}</DataList.ItemValue>
              </DataList.Item>
              <DataList.Item>
                <DataList.ItemLabel>Joined</DataList.ItemLabel>
                <DataList.ItemValue>{formatDate(user.created_at)}</DataList.ItemValue>
              </DataList.Item>
              <DataList.Item>
                <DataList.ItemLabel>Projects</DataList.ItemLabel>
                <DataList.ItemValue>
                  <Link asChild color="brand.fg">
                    <NextLink href={`/projects?owner=${user.id}`}>{user.project_count}</NextLink>
                  </Link>
                </DataList.ItemValue>
              </DataList.Item>
            </DataList.Root>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                update.mutate(
                  { name: name.trim(), version: user.version },
                  { onSuccess: () => toaster.success({ title: 'Name saved' }) },
                )
              }}
            >
              <HStack align="end">
                <Field.Root>
                  <Field.Label>Name</Field.Label>
                  <Input value={name} maxLength={500} onChange={(e) => setName(e.target.value)} />
                </Field.Root>
                <Button type="submit" loading={update.isPending} disabled={!name.trim() || name.trim() === user.name}>
                  Save
                </Button>
              </HStack>
            </form>

            <HStack>
              <Button
                variant="outline"
                disabled={isMe && user.activated}
                loading={update.isPending}
                onClick={() =>
                  update.mutate(
                    { activated: !user.activated, version: user.version },
                    { onSuccess: () => toaster.success({ title: user.activated ? 'Account deactivated' : 'Account activated' }) },
                  )
                }
              >
                {user.activated ? 'Deactivate' : 'Activate'}
              </Button>
              <Text fontSize="xs" color="fg.muted">
                {user.activated
                  ? 'A deactivated user can sign in but not use the app.'
                  : 'Activates the account without the email link.'}
              </Text>
            </HStack>
            <FormAlert status="error">{update.error ? conflict(update.error) : undefined}</FormAlert>
          </Card.Body>
        </Card.Root>

        <Card.Root variant="outline">
          <Card.Header>
            <Heading size="md">Permissions</Heading>
          </Card.Header>
          <Card.Body gap={4}>
            {catalogue.data?.data.map((code) => {
              const lockedForMe = isMe && code === ADMIN_PERMISSION
              return (
                <Checkbox.Root
                  key={code}
                  checked={granted.includes(code)}
                  disabled={lockedForMe}
                  onCheckedChange={(d) => toggle(code, Boolean(d.checked))}
                  alignItems="start"
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control mt="0.5" />
                  <Checkbox.Label>
                    <Text fontFamily="mono" fontSize="sm">
                      {code}
                    </Text>
                    <Text fontSize="xs" color="fg.muted" fontWeight="normal">
                      {PERMISSION_HELP[code] ?? ''}
                      {lockedForMe ? ' (you cannot remove your own admin access)' : ''}
                    </Text>
                  </Checkbox.Label>
                </Checkbox.Root>
              )
            })}
            <HStack flexWrap="wrap">
              <Button
                colorPalette="brand"
                disabled={!permissionsChanged}
                loading={setPermissions.isPending}
                onClick={() =>
                  setPermissions.mutate(granted, { onSuccess: () => toaster.success({ title: 'Permissions saved' }) })
                }
              >
                Save permissions
              </Button>
              {catalogue.data && !user.permissions.includes(ADMIN_PERMISSION) && (
                <Button
                  variant="outline"
                  loading={setPermissions.isPending}
                  onClick={() =>
                    setPermissions.mutate([...new Set([...user.permissions, ...catalogue.data.admin_set])], {
                      onSuccess: () => toaster.success({ title: `${user.name} is now an admin` }),
                    })
                  }
                >
                  Make admin
                </Button>
              )}
            </HStack>
            <Text fontSize="xs" color="fg.muted">
              &quot;Make admin&quot; grants {catalogue.data?.admin_set.join(', ')}.
            </Text>
            <FormAlert status="error">{setPermissions.error ? errorMessage(setPermissions.error) : undefined}</FormAlert>
          </Card.Body>
        </Card.Root>
      </SimpleGrid>

      <Card.Root variant="outline" borderColor="red.muted">
        <Card.Body gap={3}>
          <Heading size="sm">Delete user</Heading>
          <Text fontSize="sm" color="fg.muted">
            Deletes the account with its projects, devices and readings. This cannot be undone.
          </Text>
          {isMe ? (
            <Text fontSize="sm">You cannot delete your own account here.</Text>
          ) : (
            <ConfirmButton
              alignSelf="start"
              confirmLabel={`Delete ${user.email} and all their data`}
              loading={remove.isPending}
              onConfirm={() =>
                remove.mutate(user.id, {
                  onSuccess: () => {
                    toaster.success({ title: 'User deleted' })
                    router.replace('/users')
                  },
                })
              }
            >
              Delete user
            </ConfirmButton>
          )}
          <FormAlert status="error">{remove.error ? errorMessage(remove.error) : undefined}</FormAlert>
        </Card.Body>
      </Card.Root>
    </Stack>
  )
}
