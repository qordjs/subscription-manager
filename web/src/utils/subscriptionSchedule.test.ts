import { describe, expect, test } from 'vitest'
import type { SubscriptionResponse } from '../types/subscription'
import {
  calculateCategoryShares,
  diffDays,
  formatFullDateWithWeekday,
  formatNextBillingNotice,
  formatRelativeBillingDate,
  getDaysInMonth,
  getInitialLetter,
  groupSubscriptions,
  summarizeDailyPayments,
} from './subscriptionSchedule'

function makeSubscription(overrides: Partial<SubscriptionResponse>): SubscriptionResponse {
  return {
    id: 1,
    name: '넷플릭스',
    amount: 13500,
    billingCycle: 'MONTHLY',
    cycleInterval: 1,
    startDate: '2026-01-17',
    status: 'ACTIVE',
    canceledAt: null,
    nextBillingDate: '2026-12-17',
    category: { id: 2, name: '영상' },
    ...overrides,
  }
}

describe('diffDays', () => {
  test('같은 날과 월말·연말·윤년 경계를 정확히 계산한다', () => {
    expect(diffDays('2026-12-14', '2026-12-14')).toBe(0)
    expect(diffDays('2026-12-14', '2026-12-21')).toBe(7)
    expect(diffDays('2026-12-31', '2027-01-01')).toBe(1)
    expect(diffDays('2026-01-31', '2026-02-01')).toBe(1)
    expect(diffDays('2026-02-28', '2026-03-01')).toBe(1)
    expect(diffDays('2024-02-28', '2024-03-01')).toBe(2)
    expect(diffDays('2026-12-15', '2026-12-14')).toBe(-1)
  })
})

describe('formatRelativeBillingDate', () => {
  test('오늘~7일 뒤는 임박한 상대 문구로 표시한다', () => {
    expect(formatRelativeBillingDate('2026-12-14', '2026-12-14')).toEqual({ text: '오늘', isImminent: true })
    expect(formatRelativeBillingDate('2026-12-15', '2026-12-14')).toEqual({ text: '내일', isImminent: true })
    expect(formatRelativeBillingDate('2026-12-17', '2026-12-14')).toEqual({ text: '3일 뒤', isImminent: true })
    expect(formatRelativeBillingDate('2026-12-21', '2026-12-14')).toEqual({ text: '7일 뒤', isImminent: true })
  })

  test('연말을 넘겨도 7일 안이면 상대 문구로 표시한다', () => {
    expect(formatRelativeBillingDate('2027-01-01', '2026-12-31')).toEqual({ text: '내일', isImminent: true })
    expect(formatRelativeBillingDate('2027-01-05', '2026-12-29')).toEqual({ text: '7일 뒤', isImminent: true })
    expect(formatRelativeBillingDate('2027-01-06', '2026-12-29')).toEqual({ text: '1월 6일', isImminent: false })
  })

  test('8일 이후는 내년이어도 월·일만 쓰고, 1년 이상 뒤면 연도를 포함한다', () => {
    expect(formatRelativeBillingDate('2026-12-22', '2026-12-14')).toEqual({ text: '12월 22일', isImminent: false })
    expect(formatRelativeBillingDate('2027-01-05', '2026-12-14')).toEqual({ text: '1월 5일', isImminent: false })
    expect(formatRelativeBillingDate('2027-12-13', '2026-12-14')).toEqual({ text: '12월 13일', isImminent: false })
    expect(formatRelativeBillingDate('2027-12-14', '2026-12-14')).toEqual({
      text: '2027년 12월 14일',
      isImminent: false,
    })
    expect(formatRelativeBillingDate('2028-01-05', '2026-12-14')).toEqual({
      text: '2028년 1월 5일',
      isImminent: false,
    })
  })
})

describe('formatFullDateWithWeekday & formatNextBillingNotice', () => {
  test('요일을 포함한 한국어 날짜를 만든다', () => {
    expect(formatFullDateWithWeekday('2026-12-17')).toBe('2026년 12월 17일 목요일')
    expect(formatFullDateWithWeekday('2027-01-01')).toBe('2027년 1월 1일 금요일')
  })

  test('상세 안내 문구와 임박 여부를 구분한다', () => {
    expect(formatNextBillingNotice('2026-12-14', '2026-12-14')).toEqual({
      headline: '오늘 결제돼요',
      dateText: '2026년 12월 14일 월요일',
      isImminent: true,
    })
    expect(formatNextBillingNotice('2026-12-15', '2026-12-14')).toEqual({
      headline: '내일 결제돼요',
      dateText: '2026년 12월 15일 화요일',
      isImminent: true,
    })
    expect(formatNextBillingNotice('2026-12-17', '2026-12-14')).toEqual({
      headline: '3일 뒤 결제돼요',
      dateText: '2026년 12월 17일 목요일',
      isImminent: true,
    })
    expect(formatNextBillingNotice('2027-01-05', '2026-12-14')).toEqual({
      headline: '22일 뒤 결제돼요',
      dateText: '2027년 1월 5일 화요일',
      isImminent: false,
    })
  })
})

describe('groupSubscriptions', () => {
  test('7일 안, 그 이후, 해지한 구독으로 나누고 연말 경계를 처리한다', () => {
    const todaySub = makeSubscription({ id: 1, nextBillingDate: '2026-12-28' })
    const newYearSub = makeSubscription({ id: 2, nextBillingDate: '2027-01-04' }) // 7일 뒤
    const laterSub = makeSubscription({ id: 3, nextBillingDate: '2027-01-05' }) // 8일 뒤
    const canceledSub = makeSubscription({
      id: 4,
      status: 'CANCELED',
      nextBillingDate: null,
      canceledAt: '2026-12-10',
    })

    const grouped = groupSubscriptions([todaySub, newYearSub, laterSub, canceledSub], '2026-12-28')
    expect(grouped.upcoming.map((s) => s.id)).toEqual([1, 2])
    expect(grouped.later.map((s) => s.id)).toEqual([3])
    expect(grouped.canceled.map((s) => s.id)).toEqual([4])
  })
})

describe('getDaysInMonth & summarizeDailyPayments', () => {
  test('월별 실제 일수(평년 2월, 윤년 2월, 30일, 31일)를 구한다', () => {
    expect(getDaysInMonth('2026-02')).toBe(28)
    expect(getDaysInMonth('2024-02')).toBe(29)
    expect(getDaysInMonth('2026-04')).toBe(30)
    expect(getDaysInMonth('2026-12')).toBe(31)
  })

  test('지난 결제는 오늘 이전, 남은 결제는 오늘을 포함한다', () => {
    const result = summarizeDailyPayments(
      '2026-12',
      [
        { date: '2026-12-01', amount: 5000 },
        { date: '2026-12-05', amount: 99000 },
        { date: '2026-12-08', amount: 5000 },
        { date: '2026-12-14', amount: 12000.5 },
        { date: '2026-12-17', amount: 13500 },
      ],
      '2026-12-14',
    )

    expect(result.pastAmount).toBe(109000)
    expect(result.remainingAmount).toBe(25500.5)
    expect(result.days).toHaveLength(31)
    expect(result.days[0].kind).toBe('past')
    expect(result.days[13].kind).toBe('today-payment')
    expect(result.days[16].kind).toBe('upcoming')
    expect(result.days[1].kind).toBe('empty')
    expect(result.todayDay).toBe(14)
    expect(result.hasTodayPayment).toBe(true)
    expect(result.ariaLabel).toBe('12월 결제일: 1, 5, 8, 14, 17일. 오늘은 14일(결제 있음)')
  })

  test('오늘 결제가 없어도 오늘을 구분하고 스크린 리더 설명에 담는다', () => {
    const result = summarizeDailyPayments(
      '2026-02',
      [
        { date: '2026-02-01', amount: 5000 },
        { date: '2026-02-28', amount: 10000 },
      ],
      '2026-02-28',
    )

    expect(result.days).toHaveLength(28)
    expect(result.pastAmount).toBe(5000)
    expect(result.remainingAmount).toBe(10000)
    expect(result.days[27].kind).toBe('today-payment')

    const noTodayPayment = summarizeDailyPayments('2026-02', [{ date: '2026-02-01', amount: 5000 }], '2026-02-28')
    expect(noTodayPayment.days[27].kind).toBe('today-empty')
    expect(noTodayPayment.hasTodayPayment).toBe(false)
    expect(noTodayPayment.ariaLabel).toBe('2월 결제일: 1일. 오늘은 28일(결제 없음)')
  })
})

describe('calculateCategoryShares', () => {
  test('비율을 정수 %로 계산하고 0%로 반올림되면 1% 미만으로 표시한다', () => {
    const shares = calculateCategoryShares(
      [
        { categoryId: 1, categoryName: '업무', amount: 99000 },
        { categoryId: null, categoryName: null, amount: 25000 },
        { categoryId: 2, categoryName: '영상', amount: 13500 },
      ],
      137500,
    )
    expect(shares.map((s) => s.percentLabel)).toEqual(['72%', '18%', '10%'])

    const tiny = calculateCategoryShares(
      [
        { categoryId: 1, categoryName: '큰 구독', amount: 1000000 },
        { categoryId: 2, categoryName: '아주 작은 구독', amount: 400 },
      ],
      1000400,
    )
    expect(tiny[0].percentLabel).toBe('100%')
    expect(tiny[1].percentLabel).toBe('1% 미만')
  })
})

test('첫 글자 아이콘 문자를 추출한다', () => {
  expect(getInitialLetter('넷플릭스')).toBe('넷')
  expect(getInitialLetter('adobe')).toBe('A')
  expect(getInitialLetter('  주간 신문')).toBe('주')
  expect(getInitialLetter('')).toBe('?')
})
