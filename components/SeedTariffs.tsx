'use client'

import { useState } from 'react'
import { Button, Card, Checkbox, Heading, List, Stack, Text } from '@chakra-ui/react'
import { LuDatabaseZap } from 'react-icons/lu'
import FormAlert from './ui/FormAlert'
import { useSeedTariffs } from '../hooks/api'
import { errorMessage } from '../network/responses'

/**
 * Adds Egypt's official tariff schemes (EgyptERA, April 2026) through
 * POST /v1/admin/seed/tariffs. Existing schemes with the same title are kept
 * unless "replace" is ticked, which resets their rates and groups.
 */
export default function SeedTariffs() {
  const seed = useSeedTariffs()
  const [replace, setReplace] = useState(false)
  const result = seed.data?.data

  return (
    <Card.Root variant="outline">
      <Card.Body gap={4}>
        <Stack gap={1}>
          <Heading size="md">Seed official tariffs</Heading>
          <Text fontSize="sm" color="fg.muted">
            Adds EgyptERA&apos;s residential, commercial and irrigation tariffs (April 2026), with consumption groups,
            monthly fees and the source page. Check them against the regulator before relying on them.
          </Text>
        </Stack>
        <Checkbox.Root checked={replace} onCheckedChange={(d) => setReplace(Boolean(d.checked))}>
          <Checkbox.HiddenInput />
          <Checkbox.Control />
          <Checkbox.Label>Replace the rates of schemes that already exist</Checkbox.Label>
        </Checkbox.Root>
        <Button alignSelf="start" colorPalette="brand" loading={seed.isPending} onClick={() => seed.mutate(replace)}>
          <LuDatabaseZap /> Seed tariffs
        </Button>
        <FormAlert status="error">{seed.error ? errorMessage(seed.error) : undefined}</FormAlert>
        {result && (
          <FormAlert status="success">
            <Stack gap={1}>
              {(['created', 'updated', 'skipped'] as const).map((k) =>
                result[k].length > 0 ? (
                  <Stack key={k} gap={0}>
                    <Text fontWeight="semibold" textTransform="capitalize">
                      {k} ({result[k].length})
                    </Text>
                    <List.Root ps={4}>
                      {result[k].map((title) => (
                        <List.Item key={title}>{title}</List.Item>
                      ))}
                    </List.Root>
                  </Stack>
                ) : null,
              )}
            </Stack>
          </FormAlert>
        )}
      </Card.Body>
    </Card.Root>
  )
}
