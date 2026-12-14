import type { MonthlySummaryResponse } from '../types/summary'
import type { SubscriptionRequest, SubscriptionResponse } from '../types/subscription'
import { request } from './client'

const BASE_PATH = '/api/subscriptions'

export function getSubscriptions() {
  return request<SubscriptionResponse[]>(BASE_PATH)
}

export function getMonthlySummary() {
  return request<MonthlySummaryResponse>(`${BASE_PATH}/monthly-summary`)
}

export function getSubscription(id: number) {
  return request<SubscriptionResponse>(`${BASE_PATH}/${id}`)
}

export function createSubscription(body: SubscriptionRequest) {
  return request<SubscriptionResponse>(BASE_PATH, { method: 'POST', body })
}

export function updateSubscription(id: number, body: SubscriptionRequest) {
  return request<SubscriptionResponse>(`${BASE_PATH}/${id}`, { method: 'PUT', body })
}

export function cancelSubscription(id: number) {
  return request<SubscriptionResponse>(`${BASE_PATH}/${id}/cancel`, { method: 'POST' })
}
