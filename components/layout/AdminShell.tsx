'use client'

import NextLink from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { Badge, Box, Button, Center, Container, Flex, Heading, HStack, Spinner, Stack, Text } from '@chakra-ui/react'
import { LuFileText, LuFolderKanban, LuLayoutDashboard, LuReceipt, LuUsers } from 'react-icons/lu'
import FormAlert from '../ui/FormAlert'
import { ADMIN_PERMISSION, useLogout, useMe } from '../../hooks/api'
import { useSignedIn } from '../../lib/session'
import { errorMessage } from '../../network/responses'
import type { Me } from '../../network/types'

const NAV = [
  { href: '/', label: 'Overview', icon: <LuLayoutDashboard /> },
  { href: '/users', label: 'Users', icon: <LuUsers /> },
  { href: '/projects', label: 'Projects', icon: <LuFolderKanban /> },
  { href: '/tariffs', label: 'Tariffs', icon: <LuReceipt /> },
  { href: '/documents', label: 'Energy documents', icon: <LuFileText /> },
]

function Loading() {
  return (
    <Center minH="60vh">
      <Spinner size="lg" color="brand.600" />
    </Center>
  )
}

const noSubscribe = () => () => {}

/**
 * The dashboard frame. Only signed-in users holding admin:access see the
 * page; others are sent to /login. The API checks the permission again on
 * every admin request, so this is a convenience, not the security boundary.
 */
export default function AdminShell({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  const signedIn = useSignedIn()
  // The session lives in localStorage, so the server and the first client
  // render both show the spinner; the check happens on the client only.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false)
  const router = useRouter()
  const pathname = usePathname()
  const me = useMe()

  useEffect(() => {
    if (hydrated && !signedIn) router.replace(`/login?next=${encodeURIComponent(pathname)}`)
  }, [hydrated, signedIn, router, pathname])

  if (!hydrated || !signedIn || me.isPending) return <Loading />
  if (me.error) {
    return (
      <Container maxW="md" py={16}>
        <FormAlert status="error">{errorMessage(me.error)}</FormAlert>
      </Container>
    )
  }
  if (!me.data.permissions.includes(ADMIN_PERMISSION)) return <NotAdmin me={me.data} />

  return (
    <Flex minH="100vh" bg="bg.subtle">
      <Box
        as="aside"
        w="60"
        flexShrink={0}
        bg="bg"
        borderEndWidth="1px"
        display={{ base: 'none', md: 'block' }}
        position="sticky"
        top={0}
        h="100vh"
      >
        <Stack p={4} gap={6} h="full">
          <Stack gap={0}>
            <Text fontWeight="bold">Renewable Buddy</Text>
            <Text fontSize="sm" color="fg.muted">
              Admin
            </Text>
          </Stack>
          <Stack as="nav" gap={1}>
            {NAV.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
              return (
                <Button
                  key={item.href}
                  asChild
                  justifyContent="start"
                  variant={active ? 'subtle' : 'ghost'}
                  colorPalette={active ? 'brand' : 'gray'}
                >
                  <NextLink href={item.href}>
                    {item.icon} {item.label}
                  </NextLink>
                </Button>
              )
            })}
          </Stack>
          <Box flex="1" />
          <UserBox me={me.data} />
        </Stack>
      </Box>
      <Box flex="1" minW={0}>
        <HStack as="nav" gap={1} p={2} overflowX="auto" display={{ base: 'flex', md: 'none' }} bg="bg" borderBottomWidth="1px">
          {NAV.map((item) => (
            <Button key={item.href} asChild size="sm" variant="ghost">
              <NextLink href={item.href}>{item.label}</NextLink>
            </Button>
          ))}
        </HStack>
        <Container maxW="6xl" py={8}>
          <Stack gap={6}>
            <Flex justify="space-between" align="center" gap={4} flexWrap="wrap">
              <Heading size="2xl">{title}</Heading>
              {actions}
            </Flex>
            {children}
          </Stack>
        </Container>
      </Box>
    </Flex>
  )
}

function UserBox({ me }: { me: Me }) {
  const logout = useLogout()
  const router = useRouter()
  return (
    <Stack gap={2} fontSize="sm">
      <Stack gap={0}>
        <Text fontWeight="medium">{me.user.name}</Text>
        <Text color="fg.muted" truncate>
          {me.user.email}
        </Text>
      </Stack>
      <Button
        size="sm"
        variant="outline"
        loading={logout.isPending}
        onClick={() => logout.mutate(undefined, { onSettled: () => router.replace('/login') })}
      >
        Sign out
      </Button>
    </Stack>
  )
}

function NotAdmin({ me }: { me: Me }) {
  const logout = useLogout()
  const router = useRouter()
  return (
    <Container maxW="md" py={16}>
      <Stack gap={4}>
        <Heading size="xl">No admin access</Heading>
        <Text>
          {me.user.email} is signed in but doesn&apos;t have the <Badge>{ADMIN_PERMISSION}</Badge> permission. Ask
          another admin to grant it, or run <code>make admin email={me.user.email}</code> in the server project.
        </Text>
        <Button
          alignSelf="start"
          variant="outline"
          onClick={() => logout.mutate(undefined, { onSettled: () => router.replace('/login') })}
        >
          Sign in as someone else
        </Button>
      </Stack>
    </Container>
  )
}
