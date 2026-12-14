import type { ErrorResponse, FieldError } from '../types/error'

/** 모든 API 실패를 나타낸다. message는 화면에 그대로 보여 줄 수 있는 문구다. */
export class ApiError extends Error {
  /** 서버에 닿지 못했으면 0 */
  readonly status: number
  readonly code: string
  readonly fieldErrors: FieldError[]

  constructor(status: number, code: string, message: string, fieldErrors: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT'
  body?: unknown
}

let handleUnauthenticated: (() => void) | undefined

/** 로그인이 안 됐거나 풀렸다는 응답(UNAUTHENTICATED)을 받을 때마다 부를 함수를 정한다. */
export function setUnauthenticatedHandler(handler: (() => void) | undefined) {
  handleUnauthenticated = handler
}

function getCsrfToken(): string | undefined {
  return document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    ?.slice('XSRF-TOKEN='.length)
}

/** 서버는 변경 요청마다 CSRF 토큰을 요구한다. 로그인·로그아웃 뒤에는 쿠키가 지워지므로 없으면 다시 받는다. */
async function loadCsrfToken(): Promise<string | undefined> {
  if (getCsrfToken() === undefined) {
    await fetch('/api/auth/me')
  }
  return getCsrfToken()
}

export async function request<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  let response: Response
  try {
    const headers: Record<string, string> = {}
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }
    const csrfToken = method === 'GET' ? undefined : await loadCsrfToken()
    if (csrfToken !== undefined) {
      headers['X-XSRF-TOKEN'] = csrfToken
    }
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', '서버에 연결할 수 없습니다. 네트워크 상태를 확인해 주세요.')
  }

  if (response.status === 204) {
    return undefined as T
  }

  // 서버가 꺼져 있으면 proxy가 JSON이 아닌 본문으로 응답할 수 있다
  const data: unknown = await response.json().catch(() => undefined)

  if (response.ok && data !== undefined) {
    return data as T
  }
  if (!response.ok && isErrorResponse(data)) {
    if (data.code === 'UNAUTHENTICATED') {
      handleUnauthenticated?.()
    }
    throw new ApiError(response.status, data.code, data.detail, data.errors)
  }
  throw new ApiError(response.status, 'UNKNOWN_ERROR', '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.')
}

function isErrorResponse(data: unknown): data is ErrorResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    'code' in data &&
    typeof data.code === 'string' &&
    'detail' in data &&
    typeof data.detail === 'string'
  )
}
