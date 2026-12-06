'use client'

import { useState, type ReactNode } from 'react'
import { Button, HStack, Stat, Text, type ButtonProps } from '@chakra-ui/react'
import type { PageMetadata } from '../../network/types'

/** Previous / next for the API's paged lists. */
export function Pager({ meta, page, onPage }: { meta?: PageMetadata; page: number; onPage: (page: number) => void }) {
  const last = meta?.last_page ?? 1
  if (!meta?.total_records) return null
  return (
    <HStack justify="space-between" fontSize="sm">
      <Text color="fg.muted">
        {meta.total_records} total · page {page} of {last}
      </Text>
      <HStack>
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button size="sm" variant="outline" disabled={page >= last} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </HStack>
    </HStack>
  )
}

/** A destructive button that asks once more before acting. */
export function ConfirmButton({
  children,
  confirmLabel,
  onConfirm,
  loading,
  ...props
}: ButtonProps & { confirmLabel: string; onConfirm: () => void; loading?: boolean }) {
  const [armed, setArmed] = useState(false)
  if (!armed) {
    return (
      <Button colorPalette="red" variant="ghost" {...props} onClick={() => setArmed(true)}>
        {children}
      </Button>
    )
  }
  return (
    <HStack gap={1}>
      <Button
        colorPalette="red"
        {...props}
        loading={loading}
        onClick={() => {
          onConfirm()
          setArmed(false)
        }}
      >
        {confirmLabel}
      </Button>
      <Button variant="ghost" size={props.size} onClick={() => setArmed(false)}>
        Cancel
      </Button>
    </HStack>
  )
}

export function StatTile({ label, value, help }: { label: string; value: ReactNode; help?: ReactNode }) {
  return (
    <Stat.Root borderWidth="1px" rounded="lg" p={4} bg="bg">
      <Stat.Label>{label}</Stat.Label>
      <Stat.ValueText>{value}</Stat.ValueText>
      {help && <Stat.HelpText>{help}</Stat.HelpText>}
    </Stat.Root>
  )
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}
