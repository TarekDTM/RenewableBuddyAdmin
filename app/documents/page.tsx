'use client'

import { useState, type FormEvent } from 'react'
import { Button, Card, Field, Heading, HStack, Input, Link, Skeleton, Stack, Table, Text, Textarea } from '@chakra-ui/react'
import { LuPlus } from 'react-icons/lu'
import AdminShell from '@/components/layout/AdminShell'
import FormAlert from '@/components/ui/FormAlert'
import { ConfirmButton, formatDate, Pager } from '@/components/ui/bits'
import { toaster } from '@/components/ui/toaster'
import { useDeleteDocument, useDocuments, useSaveDocument, type DocumentInput } from '@/hooks/api'
import { useDebounced } from '@/hooks/useDebounced'
import { ApiError, errorMessage } from '@/network/responses'
import type { EnergyDocument } from '@/network/types'

export default function DocumentsPage() {
  const [editing, setEditing] = useState<EnergyDocument | 'new' | null>(null)
  return (
    <AdminShell
      title="Energy documents"
      actions={
        <Button colorPalette="brand" onClick={() => setEditing('new')}>
          <LuPlus /> New document
        </Button>
      }
    >
      <Stack gap={6}>
        {editing && (
          <DocumentForm
            key={editing === 'new' ? 'new' : editing.id}
            doc={editing === 'new' ? undefined : editing}
            onDone={() => setEditing(null)}
          />
        )}
        <Documents onEdit={setEditing} />
      </Stack>
    </AdminShell>
  )
}

function Documents({ onEdit }: { onEdit: (doc: EnergyDocument) => void }) {
  const [title, setTitle] = useState('')
  const [page, setPage] = useState(1)
  const query = useDebounced(title.trim(), 300)
  const docs = useDocuments(query, page)
  const remove = useDeleteDocument()

  return (
    <Stack gap={4}>
      <Input
        maxW="sm"
        placeholder="Search by title"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value)
          setPage(1)
        }}
      />
      <FormAlert status="error">
        {docs.error ? errorMessage(docs.error) : remove.error ? errorMessage(remove.error) : undefined}
      </FormAlert>
      {docs.isPending ? (
        <Skeleton h="48" />
      ) : docs.data && docs.data.data.length === 0 ? (
        <Text color="fg.muted">No documents.</Text>
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="lg" bg="bg">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>Title</Table.ColumnHeader>
                <Table.ColumnHeader>Description</Table.ColumnHeader>
                <Table.ColumnHeader>File</Table.ColumnHeader>
                <Table.ColumnHeader>Updated</Table.ColumnHeader>
                <Table.ColumnHeader />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {docs.data?.data.map((d) => (
                <Table.Row key={d.id}>
                  <Table.Cell fontWeight="medium">{d.title}</Table.Cell>
                  <Table.Cell maxW="sm" truncate>
                    {d.description}
                  </Table.Cell>
                  <Table.Cell maxW="xs" truncate>
                    {/^https?:\/\//.test(d.storage_url) ? (
                      <Link href={d.storage_url} target="_blank" rel="noreferrer" color="brand.fg">
                        {d.storage_url}
                      </Link>
                    ) : (
                      d.storage_url
                    )}
                  </Table.Cell>
                  <Table.Cell>{formatDate(d.updated_at || d.created_at)}</Table.Cell>
                  <Table.Cell>
                    <HStack justify="end" gap={1}>
                      <Button size="xs" variant="ghost" onClick={() => onEdit(d)}>
                        Edit
                      </Button>
                      <ConfirmButton
                        size="xs"
                        confirmLabel="Delete"
                        loading={remove.isPending && remove.variables === d.id}
                        onConfirm={() => remove.mutate(d.id, { onSuccess: () => toaster.success({ title: 'Document deleted' }) })}
                      >
                        Delete
                      </ConfirmButton>
                    </HStack>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
      <Pager meta={docs.data?.metadata} page={page} onPage={setPage} />
    </Stack>
  )
}

function DocumentForm({ doc, onDone }: { doc?: EnergyDocument; onDone: () => void }) {
  const save = useSaveDocument()
  const [input, setInput] = useState<DocumentInput>({
    name: doc?.title ?? '',
    description: doc?.description ?? '',
    storage_url: doc?.storage_url ?? '',
  })
  const set = (patch: Partial<DocumentInput>) => setInput((i) => ({ ...i, ...patch }))
  const fieldErrors = save.error instanceof ApiError ? save.error.fieldErrors : {}
  // The API reports the title's problems under "Title".
  const titleError = fieldErrors.name ?? fieldErrors.Title

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate(
      { id: doc?.id, name: input.name.trim(), description: input.description.trim(), storage_url: input.storage_url.trim() },
      {
        onSuccess: () => {
          toaster.success({ title: doc ? 'Document saved' : 'Document created' })
          onDone()
        },
      },
    )
  }

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Heading size="md">{doc ? `Edit ${doc.title}` : 'New document'}</Heading>
      </Card.Header>
      <Card.Body>
        <form onSubmit={submit}>
          <Stack gap={4}>
            <Field.Root required invalid={Boolean(titleError)}>
              <Field.Label>Title</Field.Label>
              <Input value={input.name} onChange={(e) => set({ name: e.target.value })} />
              <Field.ErrorText>{titleError}</Field.ErrorText>
            </Field.Root>
            <Field.Root required invalid={Boolean(fieldErrors.description)}>
              <Field.Label>Description</Field.Label>
              <Textarea value={input.description} onChange={(e) => set({ description: e.target.value })} />
              <Field.ErrorText>{fieldErrors.description}</Field.ErrorText>
            </Field.Root>
            <Field.Root required invalid={Boolean(fieldErrors.storage_url)}>
              <Field.Label>File URL</Field.Label>
              <Input
                value={input.storage_url}
                placeholder="https://..."
                onChange={(e) => set({ storage_url: e.target.value })}
              />
              <Field.HelperText>Where the file is stored; the API keeps only the link.</Field.HelperText>
              <Field.ErrorText>{fieldErrors.storage_url}</Field.ErrorText>
            </Field.Root>
            <FormAlert status="error">
              {save.error && Object.keys(fieldErrors).length === 0 ? errorMessage(save.error) : undefined}
            </FormAlert>
            <HStack>
              <Button type="submit" colorPalette="brand" loading={save.isPending} disabled={!input.name.trim() || !input.description.trim() || !input.storage_url.trim()}>
                {doc ? 'Save' : 'Create'}
              </Button>
              <Button variant="ghost" onClick={onDone}>
                Cancel
              </Button>
            </HStack>
          </Stack>
        </form>
      </Card.Body>
    </Card.Root>
  )
}
