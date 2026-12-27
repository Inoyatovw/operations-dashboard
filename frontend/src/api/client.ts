export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type Query = Record<string, string | number | undefined>

function toSearch(query: Query): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

/** FastAPI отдаёт detail строкой (HTTPException) или списком (ошибки валидации). */
async function errorMessage(response: Response): Promise<string> {
  try {
    const { detail } = (await response.json()) as { detail?: unknown }
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) {
      return detail
        .map((item: { msg?: string }) => (item.msg ?? '').replace('Value error, ', ''))
        .join('; ')
    }
  } catch {
    // Тело не JSON: например, ошибка прокси, когда бэкенд не запущен.
  }
  return response.status >= 500
    ? 'Сервер не отвечает. Проверьте, что бэкенд запущен.'
    : `Ошибка запроса (${response.status})`
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: Query
  body?: unknown
  signal?: AbortSignal
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query = {}, body, signal } = options
  let response: Response
  try {
    response = await fetch(`/api${path}${toSearch(query)}`, {
      method,
      signal,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError('Нет связи с сервером', 503)
  }
  if (!response.ok) throw new ApiError(await errorMessage(response), response.status)
  return (response.status === 204 ? undefined : await response.json()) as T
}
