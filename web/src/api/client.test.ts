import { afterEach, expect, test, vi } from 'vitest'
import { ApiError, request, setUnauthenticatedHandler } from './client'

const fetchMock = vi.fn<typeof fetch>()
vi.stubGlobal('fetch', fetchMock)

const fakeDocument = { cookie: '' }
vi.stubGlobal('document', fakeDocument)

afterEach(() => {
  fetchMock.mockReset()
  fakeDocument.cookie = ''
  setUnauthenticatedHandler(undefined)
})

async function catchError(): Promise<ApiError> {
  const error: unknown = await request('/api/test').catch((e: unknown) => e)
  expect(error).toBeInstanceOf(ApiError)
  return error as ApiError
}

test('성공하면 본문을 돌려준다', async () => {
  fetchMock.mockResolvedValue(Response.json([{ id: 1 }]))

  await expect(request('/api/test')).resolves.toEqual([{ id: 1 }])
})

test('body를 JSON으로 보낸다', async () => {
  fetchMock.mockResolvedValue(Response.json({ id: 1 }, { status: 201 }))

  await request('/api/test', { method: 'POST', body: { name: '넷플릭스' } })

  expect(fetchMock).toHaveBeenCalledWith('/api/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"name":"넷플릭스"}',
  })
})

test('Validation 실패는 필드별 에러를 담는다', async () => {
  const errors = [{ field: 'amount', message: '금액은 0보다 커야 합니다.' }]
  fetchMock.mockResolvedValue(
    Response.json({ status: 400, code: 'INVALID_REQUEST', detail: '입력값이 올바르지 않습니다.', errors }, { status: 400 }),
  )

  expect(await catchError()).toMatchObject({
    status: 400,
    code: 'INVALID_REQUEST',
    message: '입력값이 올바르지 않습니다.',
    fieldErrors: errors,
  })
})

test('errors가 없는 에러 응답이면 fieldErrors는 빈 배열이다', async () => {
  fetchMock.mockResolvedValue(
    Response.json({ status: 404, code: 'SUBSCRIPTION_NOT_FOUND', detail: '구독을 찾을 수 없습니다.' }, { status: 404 }),
  )

  expect(await catchError()).toMatchObject({ status: 404, code: 'SUBSCRIPTION_NOT_FOUND', fieldErrors: [] })
})

test.each([
  ['빈 본문 500', () => new Response('', { status: 500 }), 500],
  ['HTML 502', () => new Response('<html></html>', { status: 502 }), 502],
  ['약속과 다른 JSON', () => Response.json({ error: 'x' }, { status: 500 }), 500],
  ['JSON이 아닌 200', () => new Response('<html></html>', { status: 200 }), 200],
])('%s 응답은 UNKNOWN_ERROR로 바꾼다', async (_, response, status) => {
  fetchMock.mockResolvedValue(response())

  expect(await catchError()).toMatchObject({ status, code: 'UNKNOWN_ERROR' })
})

test('연결에 실패하면 NETWORK_ERROR로 바꾼다', async () => {
  fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

  expect(await catchError()).toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
})

test('변경 요청에는 쿠키의 CSRF 토큰을 헤더에 담는다', async () => {
  fakeDocument.cookie = 'other=1; XSRF-TOKEN=token-1'
  fetchMock.mockResolvedValue(Response.json({ id: 1 }))

  await request('/api/test', { method: 'POST' })

  expect(fetchMock).toHaveBeenCalledExactlyOnceWith('/api/test', {
    method: 'POST',
    headers: { 'X-XSRF-TOKEN': 'token-1' },
    body: undefined,
  })
})

test('CSRF 토큰이 없으면 먼저 받아 온다', async () => {
  fetchMock.mockImplementation(async (path) => {
    if (path === '/api/auth/me') fakeDocument.cookie = 'XSRF-TOKEN=token-2'
    return Response.json({})
  })

  await request('/api/test', { method: 'POST' })

  expect(fetchMock.mock.calls.map(([path]) => path)).toEqual(['/api/auth/me', '/api/test'])
  expect(fetchMock.mock.lastCall?.[1]?.headers).toEqual({ 'X-XSRF-TOKEN': 'token-2' })
})

test('본문이 없는 204는 성공이다', async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

  await expect(request('/api/test')).resolves.toBeUndefined()
})

test('로그인이 풀렸을 때만 알려 준다', async () => {
  const handler = vi.fn()
  setUnauthenticatedHandler(handler)
  const error = (code: string) => Response.json({ status: 401, code, detail: '에러' }, { status: 401 })

  fetchMock.mockResolvedValue(error('LOGIN_FAILED'))
  await catchError()
  expect(handler).not.toHaveBeenCalled()

  fetchMock.mockResolvedValue(error('UNAUTHENTICATED'))
  await catchError()
  expect(handler).toHaveBeenCalledOnce()
})
