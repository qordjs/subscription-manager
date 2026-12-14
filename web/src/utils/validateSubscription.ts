import type { BillingCycle, SubscriptionRequest } from '../types/subscription'

/** 선택 칸에서 미분류를 나타내는 값 */
export const UNCATEGORIZED = 'none'

/** 입력 중인 값. 숫자 칸도 지우거나 잘못 쓴 상태를 구분할 수 있게 문자열로 둔다. */
export interface SubscriptionFormValues {
  name: string
  amount: string
  billingCycle: BillingCycle
  cycleInterval: string
  startDate: string
  /** 선택 칸의 값이라 문자열이다. 미분류면 UNCATEGORIZED */
  categoryId: string
}

export type SubscriptionFormErrors = Partial<Record<keyof SubscriptionFormValues, string>>

type ValidationResult = { request: SubscriptionRequest } | { errors: SubscriptionFormErrors }

/** 백엔드 SubscriptionRequest의 Validation과 같은 규칙으로 검사한다. */
export function validateSubscription(values: SubscriptionFormValues): ValidationResult {
  const errors: SubscriptionFormErrors = {}

  if (values.name.trim() === '') {
    errors.name = '이름을 입력해 주세요.'
  } else if (values.name.length > 100) {
    errors.name = '이름은 100자 이하여야 합니다.'
  }

  const amountText = values.amount.trim().replaceAll(',', '')
  if (amountText === '') {
    errors.amount = '금액을 입력해 주세요.'
  } else if (!/^\d{1,17}(\.\d{1,2})?$/.test(amountText)) {
    errors.amount = '금액은 숫자로, 소수는 2자리까지 입력해 주세요.'
  } else if (Number(amountText) <= 0) {
    errors.amount = '금액은 0보다 커야 합니다.'
  }

  const interval = parseInterval(values.cycleInterval)
  if (interval === null) {
    errors.cycleInterval = '간격은 1부터 365까지의 정수로 입력해 주세요.'
  }

  if (values.startDate === '') {
    errors.startDate = '첫 결제일을 입력해 주세요.'
  }

  if (interval === null || Object.keys(errors).length > 0) {
    return { errors }
  }
  return {
    request: {
      name: values.name,
      amount: Number(amountText),
      billingCycle: values.billingCycle,
      cycleInterval: interval,
      startDate: values.startDate,
      categoryId: values.categoryId === UNCATEGORIZED ? null : Number(values.categoryId),
    },
  }
}

/** 1~365의 정수가 아니면 null */
export function parseInterval(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) {
    return null
  }
  const interval = Number(text)
  return interval >= 1 && interval <= 365 ? interval : null
}
