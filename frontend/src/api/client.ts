/** Błąd zwracany przez API (format ProblemDetails z FastEndpoints). */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string[]>

  constructor(status: number, message: string, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

type ProblemDetails = {
  title?: string
  detail?: string
  errors?: { name: string; reason: string }[]
}

const defaultMessages: Record<number, string> = {
  400: 'Nieprawidłowe dane.',
  401: 'Sesja wygasła. Zaloguj się ponownie.',
  403: 'Brak uprawnień do tej operacji.',
  404: 'Nie znaleziono zasobu.',
  409: 'Operacja jest niedozwolona w obecnym stanie.',
}

async function toApiError(response: Response): Promise<ApiError> {
  let problem: ProblemDetails | undefined
  try {
    problem = (await response.json()) as ProblemDetails
  } catch {
    // brak treści JSON
  }

  const fieldErrors: Record<string, string[]> = {}
  for (const e of problem?.errors ?? []) {
    const key = e.name ? e.name.charAt(0).toLowerCase() + e.name.slice(1) : 'generalErrors'
    ;(fieldErrors[key] ??= []).push(e.reason)
  }

  const message =
    fieldErrors.generalErrors?.[0] ??
    problem?.detail ??
    defaultMessages[response.status] ??
    'Wystąpił nieoczekiwany błąd serwera.'

  return new ApiError(response.status, message, fieldErrors)
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown }

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options
  const isForm = body instanceof FormData

  const response = await fetch(`/api${path}`, {
    credentials: 'same-origin',
    ...rest,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  })

  if (!response.ok) throw await toApiError(response)
  if (response.status === 204 || response.headers.get('content-length') === '0') return undefined as T

  const contentType = response.headers.get('content-type') ?? ''
  return (contentType.includes('json') ? await response.json() : undefined) as T
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' }),
}
