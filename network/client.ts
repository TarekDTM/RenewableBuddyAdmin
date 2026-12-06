import { ApiError } from './responses'
import { isSignedIn, useSession } from '../lib/session'

// NEXT_PUBLIC_API_URL is the API base including the version, e.g.
// http://localhost:4000/v1 (a trailing slash is fine).
const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/v1').trim().replace(/\/+$/, '')

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** A request that needs the signed-in user (default true): a 401 then ends the local session. */
  auth?: boolean
  signal?: AbortSignal
}

/**
 * Calls the API and returns the parsed JSON body. Throws ApiError for any
 * non-2xx answer. The session travels in the API's httpOnly cookie, so
 * every request includes credentials. A 401 on an authenticated call ends
 * the local session.
 */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true, signal } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const signedIn = auth && isSignedIn()

  const url = `${BASE_URL}/${path.replace(/^\/+/, '')}`
  const send = () =>
    fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      credentials: 'include',
    })

  // The API rate-limits per IP and turns the request away before acting on
  // it, so any request can be retried after the wait it asks for.
  let response = await send()
  for (let attempt = 1; response.status === 429 && attempt <= 3; attempt++) {
    const wait = Number(response.headers.get('Retry-After')) || attempt
    await new Promise((resolve) => setTimeout(resolve, wait * 1000))
    if (signal?.aborted) break
    response = await send()
  }

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { error: text }
    }
  }

  if (!response.ok) {
    if (response.status === 401 && signedIn) {
      useSession.getState().clear()
    }
    throw new ApiError(response.status, data)
  }
  return data as T
}
