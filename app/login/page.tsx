'use client'

import { Suspense, useState, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button, Card, Center, Field, Heading, Input, Stack, Text } from '@chakra-ui/react'
import FormAlert from '@/components/ui/FormAlert'
import { useLogin } from '@/hooks/api'
import { ApiError, errorMessage } from '@/network/responses'

/** Only paths on this site, so ?next= can't send the admin elsewhere. */
function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/'
}

function LoginForm() {
  const router = useRouter()
  const next = safeNext(useSearchParams().get('next'))
  const login = useLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    login.mutate({ email: email.trim(), password }, { onSuccess: () => router.replace(next) })
  }

  const failure =
    login.error instanceof ApiError && login.error.status === 401
      ? "That email and password don't match an account."
      : login.error
        ? errorMessage(login.error)
        : undefined

  return (
    <Center minH="100vh" bg="bg.subtle" p={4}>
      <Card.Root w="full" maxW="sm">
        <Card.Body>
          <form onSubmit={submit}>
            <Stack gap={5}>
              <Stack gap={1}>
                <Heading size="xl">Renewable Buddy admin</Heading>
                <Text color="fg.muted" fontSize="sm">
                  Sign in with an account that has the admin:access permission.
                </Text>
              </Stack>
              <Field.Root>
                <Field.Label>Email</Field.Label>
                <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field.Root>
              <Field.Root>
                <Field.Label>Password</Field.Label>
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field.Root>
              <FormAlert status="error">{failure}</FormAlert>
              <Button type="submit" colorPalette="brand" loading={login.isPending} disabled={!email || !password}>
                Sign in
              </Button>
            </Stack>
          </form>
        </Card.Body>
      </Card.Root>
    </Center>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
