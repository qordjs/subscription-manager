import type { BillingCycle } from '../types/subscription'

const amountFormat = new Intl.NumberFormat('ko-KR', {
  style: 'currency',
  currency: 'KRW',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/** 12900 -> ₩12,900 */
export function formatAmount(amount: number): string {
  return amountFormat.format(amount)
}

/** 2026-12-31 -> 2026.12.31 */
export function formatDate(date: string): string {
  return date.replaceAll('-', '.')
}

/** 2026-12 -> 12월 */
export function formatMonth(month: string): string {
  return `${Number(month.split('-')[1])}월`
}

/** 카테고리가 없으면 미분류 */
export function formatCategory(name: string | null | undefined): string {
  return name ?? '미분류'
}

const CYCLE_LABELS: Record<BillingCycle, { single: string; unit: string }> = {
  DAILY: { single: '매일', unit: '일' },
  WEEKLY: { single: '매주', unit: '주' },
  MONTHLY: { single: '매월', unit: '개월' },
  YEARLY: { single: '매년', unit: '년' },
}

/** 간격이 1이면 매월, 2 이상이면 3개월마다 */
export function formatBillingCycle(cycle: BillingCycle, interval: number): string {
  const { single, unit } = CYCLE_LABELS[cycle]
  return interval === 1 ? single : `${interval}${unit}마다`
}

/** 기기 시간대의 날짜를 yyyy-MM-dd로 만든다. toISOString()은 UTC라 새벽에 하루 전 날짜가 된다. */
export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
