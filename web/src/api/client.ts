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

export async function request<T>(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', '서버에 연결할 수 없습니다. 네트워크 상태를 확인해 주세요.')
  }

  // 서버가 꺼져 있으면 proxy가 JSON이 아닌 본문으로 응답할 수 있다
  const data: unknown = await response.json().catch(() => undefined)

  if (response.ok && data !== undefined) {
    return data as T
  }
  if (!response.ok && isErrorResponse(data)) {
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
