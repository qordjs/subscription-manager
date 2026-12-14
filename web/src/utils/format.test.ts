import { expect, test } from 'vitest'
import { formatAmount, formatBillingCycle, formatCategory, formatDate, formatMonth, toDateString } from './format'

test.each([
  [12900, '₩12,900'],
  [900, '₩900'],
  [1234567, '₩1,234,567'],
  [14900.5, '₩14,900.5'],
  [0, '₩0'],
])('%d -> %s', (amount, expected) => {
  expect(formatAmount(amount)).toBe(expected)
})

test('날짜를 점으로 구분해 표시한다', () => {
  expect(formatDate('2026-12-31')).toBe('2026.12.31')
})

test.each([
  ['2026-12', '12월'],
  ['2027-01', '1월'],
])('%s -> %s', (month, expected) => {
  expect(formatMonth(month)).toBe(expected)
})

test('카테고리가 없으면 미분류로 표시한다', () => {
  expect(formatCategory('영상')).toBe('영상')
  expect(formatCategory(null)).toBe('미분류')
})

test.each([
  ['DAILY', 1, '매일'],
  ['WEEKLY', 1, '매주'],
  ['WEEKLY', 2, '2주마다'],
  ['MONTHLY', 1, '매월'],
  ['MONTHLY', 3, '3개월마다'],
  ['YEARLY', 1, '매년'],
  ['YEARLY', 2, '2년마다'],
] as const)('%s %d -> %s', (cycle, interval, expected) => {
  expect(formatBillingCycle(cycle, interval)).toBe(expected)
})

test('자정 직후와 직전에도 기기 시간대의 날짜를 쓴다', () => {
  expect(toDateString(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05')
  expect(toDateString(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
})
