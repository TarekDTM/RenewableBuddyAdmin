import { Alert } from '@chakra-ui/react'
import type { ReactNode } from 'react'

/** Inline status message (forms, notices). Renders nothing without children. */
export default function FormAlert({ status, children }: { status: 'error' | 'success' | 'info' | 'warning'; children?: ReactNode }) {
  if (!children) return null
  return (
    <Alert.Root status={status}>
      <Alert.Indicator />
      <Alert.Title whiteSpace="pre-line">{children}</Alert.Title>
    </Alert.Root>
  )
}
