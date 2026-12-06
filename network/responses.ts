// The API answers errors as {"error": "message"} or, for validation
// failures, {"error": {"field": "message", ...}}.
export type APIErrorBody = { error: string | Record<string, string> }

export class ApiError extends Error {
  readonly status: number
  /** Per-field messages from a 422 validation failure, if any. */
  readonly fieldErrors: Record<string, string>

  constructor(status: number, body: unknown) {
    const error = (body as APIErrorBody | null)?.error
    const fieldErrors = error && typeof error === 'object' ? error : {}
    const message =
      typeof error === 'string'
        ? error
        : Object.entries(fieldErrors)
            .map(([field, msg]) => `${field.replaceAll('_', ' ')}: ${msg}`)
            .join('\n') || `Request failed with status ${status}`
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

/** A readable message for any error thrown by a request. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof TypeError) return 'Could not reach the API. Check that it is running and that this origin is in its TRUSTED_CORS_ORIGINS.'
  if (error instanceof Error) return error.message
  return 'Something went wrong.'
}
