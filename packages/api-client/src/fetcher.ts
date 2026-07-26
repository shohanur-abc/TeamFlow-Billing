export type ApiFieldError = { field: string; message: string }

type ApiFailureEnvelope = {
  success: false
  data: null
  message: string
  errors: Array<string | ApiFieldError>
}

type ApiSuccessEnvelope<TData> = {
  success: true
  data: TData
  message: string | null
  errors: never[]
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly errors: Array<string | ApiFieldError>,
  ) {
    super(
      typeof errors[0] === 'string'
        ? errors[0]
        : (errors[0]?.message ?? 'Request failed'),
    )
    this.name = 'ApiError'
  }

  get messages(): string[] {
    return this.errors.map((error) =>
      typeof error === 'string' ? error : error.message,
    )
  }
}

let tokenGetter: (() => string | null) | null = null

export function configureAuthToken(getter: () => string | null): void {
  tokenGetter = getter
}

export async function fetcher<TData>(
  url: string,
  options: RequestInit,
): Promise<TData> {
  const token = tokenGetter?.()
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
  const response = await fetch(`${apiUrl}${url}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...options.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) {
    const text = await response.text()
    if (!response.ok) {
      throw new ApiError(response.status, [text || response.statusText])
    }
    return text as TData
  }

  const payload = (await response.json()) as
    | ApiSuccessEnvelope<TData>
    | ApiFailureEnvelope

  if (!response.ok || !payload.success) {
    throw new ApiError(
      response.status,
      payload.errors.length > 0 ? payload.errors : [payload.message ?? 'Request failed'],
    )
  }

  return payload.data
}

export default fetcher
export type ErrorType<TError = unknown> = ApiError & { cause?: TError }
