import type { SubscriptionResponse } from '../types/subscription'
import type { CategoryAmount, DailyPayment } from '../types/summary'
import { formatMonth } from './format'

const MS_PER_DAY = 86_400_000
const IMMINENT_DAYS = 7
const WEEKDAYS_KO = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'] as const

interface DateParts {
  year: number
  month: number
  day: number
}

function parseDateParts(date: string): DateParts {
  const [year, month, day] = date.split('-').map(Number)
  return { year, month, day }
}

function toUtcMs(parts: DateParts): number {
  return Date.UTC(parts.year, parts.month - 1, parts.day)
}

function roundAmount(value: number): number {
  return Math.round(value * 100) / 100
}

/** 두 날짜(yyyy-MM-dd) 사이의 일수 차이 (toDate - fromDate) */
export function diffDays(fromDate: string, toDate: string): number {
  return Math.round((toUtcMs(parseDateParts(toDate)) - toUtcMs(parseDateParts(fromDate))) / MS_PER_DAY)
}

/** 결제일이 기준일로부터 오늘~7일 뒤 사이인지 반환한다 */
export function isImminentPayment(nextBillingDate: string, today: string): boolean {
  const diff = diffDays(today, nextBillingDate)
  return diff >= 0 && diff <= IMMINENT_DAYS
}

function isOneYearOrMoreLater(base: DateParts, target: DateParts): boolean {
  if (target.year > base.year + 1) return true
  if (target.year < base.year + 1) return false
  if (target.month > base.month) return true
  if (target.month < base.month) return false
  return target.day >= base.day
}

export interface RelativeBillingDate {
  text: string
  isImminent: boolean
}

/**
 * 목록 오른쪽에 표시할 결제일 문구를 만든다.
 * - 0일: 오늘, 1일: 내일, 2~7일: N일 뒤 (임박)
 * - 그 이후: M월 D일 (1년 이상 뒤거나 과거 연도면 YYYY년 M월 D일)
 */
export function formatRelativeBillingDate(nextBillingDate: string, today: string): RelativeBillingDate {
  const diff = diffDays(today, nextBillingDate)
  if (diff === 0) return { text: '오늘', isImminent: true }
  if (diff === 1) return { text: '내일', isImminent: true }
  if (diff >= 2 && diff <= IMMINENT_DAYS) return { text: `${diff}일 뒤`, isImminent: true }

  const base = parseDateParts(today)
  const target = parseDateParts(nextBillingDate)
  const includeYear = isOneYearOrMoreLater(base, target) || (diff < 0 && target.year !== base.year)
  const text = includeYear
    ? `${target.year}년 ${target.month}월 ${target.day}일`
    : `${target.month}월 ${target.day}일`
  return { text, isImminent: false }
}

/** 2026-12-17 -> 2026년 12월 17일 목요일 */
export function formatFullDateWithWeekday(date: string): string {
  const parts = parseDateParts(date)
  const weekday = WEEKDAYS_KO[new Date(toUtcMs(parts)).getUTCDay()]
  return `${parts.year}년 ${parts.month}월 ${parts.day}일 ${weekday}`
}

export interface NextBillingNotice {
  headline: string
  dateText: string
  isImminent: boolean
}

/** 상세 화면의 다음 결제 안내 문구와 임박 여부를 만든다 */
export function formatNextBillingNotice(nextBillingDate: string, today: string): NextBillingNotice {
  const diff = diffDays(today, nextBillingDate)
  const dateText = formatFullDateWithWeekday(nextBillingDate)
  if (diff === 0) return { headline: '오늘 결제돼요', dateText, isImminent: true }
  if (diff === 1) return { headline: '내일 결제돼요', dateText, isImminent: true }
  if (diff >= 2 && diff <= IMMINENT_DAYS) return { headline: `${diff}일 뒤 결제돼요`, dateText, isImminent: true }
  if (diff > IMMINENT_DAYS) return { headline: `${diff}일 뒤 결제돼요`, dateText, isImminent: false }
  return { headline: '다음 결제 예정', dateText, isImminent: false }
}

export interface GroupedSubscriptions {
  upcoming: SubscriptionResponse[]
  later: SubscriptionResponse[]
  canceled: SubscriptionResponse[]
}

/** 구독 목록을 '7일 안에 결제', '그 이후', '해지한 구독' 세 묶음으로 나눈다 */
export function groupSubscriptions(subscriptions: SubscriptionResponse[], today: string): GroupedSubscriptions {
  const upcoming: SubscriptionResponse[] = []
  const later: SubscriptionResponse[] = []
  const canceled: SubscriptionResponse[] = []

  for (const subscription of subscriptions) {
    if (subscription.status === 'CANCELED') {
      canceled.push(subscription)
    } else if (subscription.nextBillingDate && isImminentPayment(subscription.nextBillingDate, today)) {
      upcoming.push(subscription)
    } else {
      later.push(subscription)
    }
  }

  return { upcoming, later, canceled }
}

/** yyyy-MM 문자열에 해당하는 달의 실제 일수를 반환한다 */
export function getDaysInMonth(month: string): number {
  const [year, monthNum] = month.split('-').map(Number)
  return new Date(Date.UTC(year, monthNum, 0)).getUTCDate()
}

export type TimelineDayKind = 'empty' | 'past' | 'upcoming' | 'today-empty' | 'today-payment'

export interface TimelineDay {
  day: number
  date: string
  amount: number
  kind: TimelineDayKind
}

export interface DailyPaymentSummary {
  pastAmount: number
  remainingAmount: number
  days: TimelineDay[]
  todayDay: number | null
  hasTodayPayment: boolean
  ariaLabel: string
}

/**
 * 이번 달 날짜별 결제 합계로 지난/남은 결제 금액과 1일~말일 결제 막대 데이터를 만든다.
 * 오늘 결제는 남은 결제에 포함한다.
 */
export function summarizeDailyPayments(
  month: string,
  dailyPayments: DailyPayment[],
  today: string,
): DailyPaymentSummary {
  let pastSum = 0
  let remainingSum = 0
  const amountByDate = new Map<string, number>()

  for (const payment of dailyPayments) {
    if (payment.date < today) {
      pastSum += payment.amount
    } else {
      remainingSum += payment.amount
    }
    amountByDate.set(payment.date, roundAmount((amountByDate.get(payment.date) ?? 0) + payment.amount))
  }

  const daysInMonth = getDaysInMonth(month)
  const paymentDays: number[] = []
  let todayDay: number | null = null
  let hasTodayPayment = false
  const days: TimelineDay[] = []

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${month}-${String(day).padStart(2, '0')}`
    const amount = amountByDate.get(date) ?? 0
    const hasPayment = amount > 0
    const isToday = date === today

    if (hasPayment) paymentDays.push(day)
    if (isToday) {
      todayDay = day
      hasTodayPayment = hasPayment
    }

    let kind: TimelineDayKind
    if (isToday) {
      kind = hasPayment ? 'today-payment' : 'today-empty'
    } else if (!hasPayment) {
      kind = 'empty'
    } else if (date < today) {
      kind = 'past'
    } else {
      kind = 'upcoming'
    }

    days.push({ day, date, amount, kind })
  }

  const monthLabel = formatMonth(month)
  const paymentPart =
    paymentDays.length > 0 ? `${monthLabel} 결제일: ${paymentDays.join(', ')}일` : `${monthLabel} 결제 없음`
  const todayPart =
    todayDay !== null ? `. 오늘은 ${todayDay}일(${hasTodayPayment ? '결제 있음' : '결제 없음'})` : ''

  return {
    pastAmount: roundAmount(pastSum),
    remainingAmount: roundAmount(remainingSum),
    days,
    todayDay,
    hasTodayPayment,
    ariaLabel: `${paymentPart}${todayPart}`,
  }
}

export interface CategoryShare extends CategoryAmount {
  /** 반올림한 정수 비율 (0~100) */
  percent: number
  /** 화면 표시용 비율 문구 ('72%', '1% 미만', '0%') */
  percentLabel: string
}

/**
 * 카테고리별 금액 비율을 정수 %로 계산한다.
 * 금액이 있는데 반올림 결과가 0%이면 '1% 미만'으로 표시한다.
 */
export function calculateCategoryShares(categories: CategoryAmount[], totalAmount: number): CategoryShare[] {
  return categories.map((category) => {
    if (totalAmount <= 0 || category.amount <= 0) {
      return { ...category, percent: 0, percentLabel: '0%' }
    }
    const rounded = Math.round((category.amount / totalAmount) * 100)
    if (rounded === 0) {
      return { ...category, percent: 0, percentLabel: '1% 미만' }
    }
    return { ...category, percent: rounded, percentLabel: `${rounded}%` }
  })
}

/** 구독 이름의 첫 글자를 아이콘 표시용으로 추출한다 */
export function getInitialLetter(name: string): string {
  const first = Array.from(name.trim())[0]
  return first ? first.toUpperCase() : '?'
}
