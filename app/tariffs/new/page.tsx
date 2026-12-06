'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, Stack, Text } from '@chakra-ui/react'
import AdminShell from '@/components/layout/AdminShell'
import MetaForm from '@/components/tariffs/MetaForm'
import FormAlert from '@/components/ui/FormAlert'
import { useCreateTariff } from '@/hooks/api'
import { ApiError, errorMessage } from '@/network/responses'

export default function NewTariffPage() {
  const router = useRouter()
  const create = useCreateTariff()
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const fieldErrors = create.error instanceof ApiError ? create.error.fieldErrors : {}

  return (
    <AdminShell title="New tariff scheme">
      <Card.Root variant="outline">
        <Card.Body>
          <Stack gap={4}>
            <Text fontSize="sm" color="fg.muted">
              Create the scheme first; you add its tiers or consumption groups on the next page. Projects can only
              pick it once it has rates.
            </Text>
            <MetaForm
              initial={{ title: '', currency: 'EGP', effective_from: today, source: '', stamp_per_kwh: '0', zero_month_fee: null }}
              submitLabel="Create scheme"
              saving={create.isPending}
              fieldErrors={fieldErrors}
              onSubmit={(meta) => create.mutate(meta, { onSuccess: ({ data }) => router.replace(`/tariffs/${data.id}`) })}
            />
            <FormAlert status="error">
              {create.error && Object.keys(fieldErrors).length === 0 ? errorMessage(create.error) : undefined}
            </FormAlert>
          </Stack>
        </Card.Body>
      </Card.Root>
    </AdminShell>
  )
}
