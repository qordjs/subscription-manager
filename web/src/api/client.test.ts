import { afterEach, expect, test, vi } from 'vitest'
import { ApiError, request } from './client'

const fetchMock = vi.fn<typeof fetch>()
vi.stubGlobal('fetch', fetchMock)

afterEach(() => {
  fetchMock.mockReset()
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
