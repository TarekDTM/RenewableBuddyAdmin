'use client'

import { useState, type FormEvent } from 'react'
import { Button, Field, Input, SimpleGrid, Stack } from '@chakra-ui/react'
import type { TariffMeta } from '../../hooks/api'

/** Title, currency, start date and source of a tariff scheme. */
export default function MetaForm({
  initial,
  submitLabel,
  saving,
  fieldErrors = {},
  onSubmit,
}: {
  initial: TariffMeta
  submitLabel: string
  saving: boolean
  fieldErrors?: Record<string, string>
  onSubmit: (meta: TariffMeta) => void
}) {
  const [meta, setMeta] = useState(initial)
  const set = (patch: Partial<TariffMeta>) => setMeta((m) => ({ ...m, ...patch }))
  const changed = JSON.stringify(meta) !== JSON.stringify(initial)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit({
      title: meta.title.trim(),
      currency: meta.currency.trim().toUpperCase(),
      effective_from: meta.effective_from,
      source: meta.source.trim(),
    })
  }

  return (
    <form onSubmit={submit}>
      <Stack gap={4}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Field.Root required invalid={Boolean(fieldErrors.title)}>
            <Field.Label>Title</Field.Label>
            <Input value={meta.title} maxLength={100} onChange={(e) => set({ title: e.target.value })} />
            <Field.HelperText>Shown to users when they pick their tariff.</Field.HelperText>
            <Field.ErrorText>{fieldErrors.title}</Field.ErrorText>
          </Field.Root>
          <Field.Root required invalid={Boolean(fieldErrors.effective_from)}>
            <Field.Label>Effective from</Field.Label>
            <Input type="date" value={meta.effective_from} onChange={(e) => set({ effective_from: e.target.value })} />
            <Field.ErrorText>{fieldErrors.effective_from}</Field.ErrorText>
          </Field.Root>
          <Field.Root required invalid={Boolean(fieldErrors.currency)}>
            <Field.Label>Currency</Field.Label>
            <Input value={meta.currency} maxLength={10} onChange={(e) => set({ currency: e.target.value })} />
            <Field.ErrorText>{fieldErrors.currency}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(fieldErrors.source)}>
            <Field.Label>Source</Field.Label>
            <Input
              value={meta.source}
              maxLength={500}
              placeholder="https://egyptera.org/..."
              onChange={(e) => set({ source: e.target.value })}
            />
            <Field.HelperText>Where the rates come from, so they can be checked later.</Field.HelperText>
            <Field.ErrorText>{fieldErrors.source}</Field.ErrorText>
          </Field.Root>
        </SimpleGrid>
        <Button
          type="submit"
          alignSelf="start"
          colorPalette="brand"
          loading={saving}
          disabled={!changed || !meta.title.trim() || !meta.effective_from || !meta.currency.trim()}
        >
          {submitLabel}
        </Button>
      </Stack>
    </form>
  )
}
