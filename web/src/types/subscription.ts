import type { CategoryResponse } from './category'

export type BillingCycle = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

export type SubscriptionStatus = 'ACTIVE' | 'CANCELED'

/** 날짜는 모두 yyyy-MM-dd 문자열이다. */
export interface SubscriptionRequest {
  name: string
  amount: number
  billingCycle: BillingCycle
  cycleInterval: number
  startDate: string
  /** null이면 미분류 */
  categoryId: number | null
}

export interface SubscriptionResponse {
  id: number
  name: string
  amount: number
  billingCycle: BillingCycle
  cycleInterval: number
  startDate: string
  status: SubscriptionStatus
  canceledAt: string | null
  /** 해지된 구독이면 null */
  nextBillingDate: string | null
  /** 미분류면 null */
  category: CategoryResponse | null
}
