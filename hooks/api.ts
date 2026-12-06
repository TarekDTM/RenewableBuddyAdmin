import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../network/client'
import { useSession, useSignedIn } from '../lib/session'
import type {
  AdminProject,
  AdminStats,
  AdminUser,
  EnergyDocument,
  Me,
  Paged,
  SeedResult,
  TariffGroup,
  TariffQuote,
  TariffScheme,
  TariffTier,
} from '../network/types'

/** The permission the API requires for every /v1/admin endpoint. */
export const ADMIN_PERMISSION = 'admin:access'

const qs = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== 0) search.set(k, String(v))
  }
  const s = search.toString()
  return s ? `?${s}` : ''
}

// ------------------------------------------------------------------ session

export function useMe() {
  const signedIn = useSignedIn()
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api<Me>('users/me'),
    enabled: signedIn,
    staleTime: 60 * 1000,
  })
}

export function useLogin() {
  const setSession = useSession((s) => s.setSession)
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (credentials: { email: string; password: string }) =>
      // The API keeps the token in an httpOnly cookie and returns its expiry.
      api<{ data: { expiry: string } }>('tokens/authentication', {
        method: 'POST',
        body: { ...credentials, session: 'cookie' },
        auth: false,
      }),
    onSuccess: ({ data }) => {
      queryClient.clear()
      setSession(data.expiry)
    },
  })
}

export function useLogout() {
  const clear = useSession((s) => s.clear)
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api<unknown>('tokens/authentication', { method: 'DELETE' }).catch(() => undefined),
    onSettled: () => {
      clear()
      queryClient.clear()
    },
  })
}

// ------------------------------------------------------------------ overview

export function useStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => (await api<{ data: AdminStats }>('admin/stats')).data,
    refetchInterval: 30 * 1000,
  })
}

// ------------------------------------------------------------------ users

export function useUsers(search: string, page: number) {
  return useQuery({
    queryKey: ['admin', 'users', search, page],
    queryFn: () => api<Paged<AdminUser>>(`admin/users${qs({ search, page, page_size: 20 })}`),
    placeholderData: keepPreviousData,
  })
}

export function useUser(id: number) {
  return useQuery({
    queryKey: ['admin', 'user', id],
    queryFn: async () => (await api<{ data: AdminUser }>(`admin/users/${id}`)).data,
  })
}

export function usePermissions() {
  return useQuery({
    queryKey: ['admin', 'permissions'],
    queryFn: () => api<{ data: string[]; admin_set: string[] }>('admin/permissions'),
    staleTime: Infinity,
  })
}

function useInvalidateAdmin() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['admin'] })
}

export function useUpdateUser(id: number) {
  const invalidate = useInvalidateAdmin()
  return useMutation({
    mutationFn: (body: { name?: string; activated?: boolean; version: number }) =>
      api<{ data: AdminUser }>(`admin/users/${id}`, { method: 'PATCH', body }),
    onSuccess: invalidate,
  })
}

export function useSetPermissions(id: number) {
  const invalidate = useInvalidateAdmin()
  return useMutation({
    mutationFn: (permissions: string[]) =>
      api<{ data: AdminUser }>(`admin/users/${id}/permissions`, { method: 'PUT', body: { permissions } }),
    onSuccess: invalidate,
  })
}

export function useDeleteUser() {
  const invalidate = useInvalidateAdmin()
  return useMutation({
    mutationFn: (id: number) => api<unknown>(`admin/users/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
}

// ------------------------------------------------------------------ projects

export function useProjects(search: string, ownerId: number, page: number) {
  return useQuery({
    queryKey: ['admin', 'projects', search, ownerId, page],
    queryFn: () =>
      api<Paged<AdminProject>>(`admin/projects${qs({ search, owner_id: ownerId, page, page_size: 20 })}`),
    placeholderData: keepPreviousData,
  })
}

export function useDeleteProject() {
  const invalidate = useInvalidateAdmin()
  return useMutation({
    mutationFn: (id: number) => api<unknown>(`admin/projects/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
}

// ------------------------------------------------------------------ tariffs

export function useTariffs() {
  return useQuery({
    queryKey: ['tariffs'],
    queryFn: async () => (await api<{ data: TariffScheme[] }>('tariff-schemes')).data,
  })
}

export function useTariff(id: number) {
  return useQuery({
    queryKey: ['tariffs', id],
    queryFn: async () => (await api<{ data: TariffScheme }>(`tariff-schemes/${id}`)).data,
  })
}

function useInvalidateTariffs() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['tariffs'] })
    queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] })
    // Bills quoted for saved schemes change with their rates.
    queryClient.invalidateQueries({ queryKey: ['tariff-quote'] })
  }
}

export interface TariffMeta {
  title: string
  currency: string
  effective_from: string
  source: string
  /** Duty on every kWh; "0" for none. */
  stamp_per_kwh: string
  /** What a month with 0 kWh costs; null for no such fee. */
  zero_month_fee: string | null
}

export function useCreateTariff() {
  const invalidate = useInvalidateTariffs()
  return useMutation({
    mutationFn: (body: TariffMeta & { tiers?: TariffTier[]; groups?: TariffGroup[] }) =>
      api<{ data: TariffScheme }>('tariff-schemes', { method: 'POST', body }),
    onSuccess: invalidate,
  })
}

export function useUpdateTariff(id: number) {
  const invalidate = useInvalidateTariffs()
  return useMutation({
    mutationFn: (body: Partial<TariffMeta> & { version: number }) =>
      api<{ data: TariffScheme }>(`tariff-schemes/${id}`, { method: 'PATCH', body }),
    onSuccess: invalidate,
  })
}

export function useReplaceTiers(id: number) {
  const invalidate = useInvalidateTariffs()
  return useMutation({
    mutationFn: (tiers: TariffTier[]) =>
      api<{ data: TariffScheme }>(`tariff-schemes/${id}/tiers`, { method: 'PUT', body: { tiers } }),
    onSuccess: invalidate,
  })
}

export function useReplaceGroups(id: number) {
  const invalidate = useInvalidateTariffs()
  return useMutation({
    mutationFn: (groups: TariffGroup[]) =>
      api<{ data: TariffScheme }>(`tariff-schemes/${id}/groups`, { method: 'PUT', body: { groups } }),
    onSuccess: invalidate,
  })
}

export function useDeleteTariff() {
  const invalidate = useInvalidateTariffs()
  return useMutation({
    mutationFn: (id: number) => api<unknown>(`tariff-schemes/${id}`, { method: 'DELETE' }),
    onSuccess: invalidate,
  })
}

export function useSeedTariffs() {
  const invalidate = useInvalidateTariffs()
  return useMutation({
    mutationFn: (replace: boolean) =>
      api<{ data: SeedResult }>('admin/seed/tariffs', { method: 'POST', body: { replace } }),
    onSuccess: invalidate,
  })
}

// ------------------------------------------------------------------ energy documents

export function useDocuments(title: string, page: number) {
  return useQuery({
    queryKey: ['documents', title, page],
    queryFn: () => api<Paged<EnergyDocument>>(`energy-documents${qs({ title, page, page_size: 20 })}`),
    placeholderData: keepPreviousData,
  })
}

export interface DocumentInput {
  name: string
  description: string
  storage_url: string
}

export function useSaveDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    // The API takes the title as "name" on create and update.
    mutationFn: ({ id, ...body }: DocumentInput & { id?: number }) =>
      id
        ? api<{ data: EnergyDocument }>(`energy-documents/${id}`, { method: 'PATCH', body })
        : api<{ data: EnergyDocument }>('energy-documents', { method: 'POST', body }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  })
}

export function useDeleteDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<unknown>(`energy-documents/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
  })
}

// ------------------------------------------------------------------ quotes

/** What the API prices with: a saved scheme, or unsaved rates for previews. */
export type QuoteTariff =
  | { scheme_id: number }
  | { scheme: Pick<TariffScheme, 'tiers' | 'groups' | 'stamp_per_kwh' | 'zero_month_fee'> & { currency?: string } }

/**
 * Monthly bills for `kwh` under the tariff, priced by the API
 * (POST /tariff-quote), so the dashboard shows exactly what users are
 * charged. Disabled while `tariff` is null.
 */
export function useTariffQuote(tariff: QuoteTariff | null, kwh: number[]) {
  return useQuery({
    queryKey: ['tariff-quote', tariff, kwh],
    queryFn: async () =>
      (
        await api<{ data: TariffQuote }>('tariff-quote', {
          method: 'POST',
          body: { ...tariff, kwh: kwh.map(String) },
        })
      ).data,
    enabled: tariff !== null && kwh.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  })
}
