import { expect, test } from 'vitest'
import { type SubscriptionFormValues, UNCATEGORIZED, validateSubscription } from './validateSubscription'

const VALID: SubscriptionFormValues = {
  name: '넷플릭스',
  amount: '13500',
  billingCycle: 'MONTHLY',
  cycleInterval: '1',
  startDate: '2026-01-31',
  categoryId: '3',
}

test('올바른 입력은 API 요청으로 바꾼다', () => {
  expect(validateSubscription(VALID)).toEqual({
    request: {
      name: '넷플릭스',
      amount: 13500,
      billingCycle: 'MONTHLY',
      cycleInterval: 1,
      startDate: '2026-01-31',
      categoryId: 3,
    },
  })
})

test('미분류는 null로 보낸다', () => {
  expect(validateSubscription({ ...VALID, categoryId: UNCATEGORIZED })).toMatchObject({ request: { categoryId: null } })
})

test.each([
  ['13,500', 13500],
  ['14900.50', 14900.5],
  [' 900 ', 900],
])('금액 %s은 %d로 읽는다', (amount, expected) => {
  expect(validateSubscription({ ...VALID, amount })).toMatchObject({ request: { amount: expected } })
})

test.each<[keyof SubscriptionFormValues, string]>([
  ['name', ''],
  ['name', '   '],
  ['name', 'a'.repeat(101)],
  ['amount', ''],
  ['amount', '0'],
  ['amount', '-100'],
  ['amount', '1.234'],
  ['amount', '1e5'],
  ['amount', '만원'],
  ['cycleInterval', ''],
  ['cycleInterval', '0'],
  ['cycleInterval', '366'],
  ['cycleInterval', '1.5'],
  ['startDate', ''],
])('%s 값이 "%s"이면 그 항목만 오류다', (field, value) => {
  const result = validateSubscription({ ...VALID, [field]: value })

  expect(result).toEqual({ errors: { [field]: expect.any(String) } })
})

test('경계값은 통과한다', () => {
  expect(validateSubscription({ ...VALID, name: 'a'.repeat(100), cycleInterval: '365' })).toHaveProperty('request')
})

test('여러 항목이 잘못되면 모두 알려 준다', () => {
  const result = validateSubscription({ ...VALID, name: '', amount: '', cycleInterval: '', startDate: '' })

  expect(result).toHaveProperty('errors')
  expect(Object.keys('errors' in result ? result.errors : {})).toEqual(['name', 'amount', 'cycleInterval', 'startDate'])
})
