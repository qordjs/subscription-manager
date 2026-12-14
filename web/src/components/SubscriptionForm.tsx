import { type FormEvent, useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { DateInput } from '@astryxdesign/core/DateInput'
import { FormLayout } from '@astryxdesign/core/FormLayout'
import { HStack } from '@astryxdesign/core/HStack'
import { Selector } from '@astryxdesign/core/Selector'
import { StackItem } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { ApiError } from '../api/client'
import type { CategoryResponse } from '../types/category'
import type { BillingCycle, SubscriptionRequest } from '../types/subscription'
import { formatBillingCycle, formatCategory, formatDate } from '../utils/format'
import {
  parseInterval,
  type SubscriptionFormErrors,
  type SubscriptionFormValues,
  UNCATEGORIZED,
  validateSubscription,
} from '../utils/validateSubscription'
import { CategoryCreateDialog } from './CategoryCreateDialog'
import { PageLayout } from './PageLayout'

const FORM_ID = 'subscription-form'

const CYCLE_OPTIONS: { value: BillingCycle; label: string }[] = [
  { value: 'DAILY', label: '일' },
  { value: 'WEEKLY', label: '주' },
  { value: 'MONTHLY', label: '개월' },
  { value: 'YEARLY', label: '년' },
]

interface SubscriptionFormProps {
  title: string
  initialValues: SubscriptionFormValues
  initialCategories: CategoryResponse[]
  onBack: () => void
  /** 저장하고 다음 화면으로 이동한다. 실패하면 ApiError를 던진다. */
  onSubmit: (request: SubscriptionRequest) => Promise<void>
}

export function SubscriptionForm({
  title,
  initialValues,
  initialCategories,
  onBack,
  onSubmit,
}: SubscriptionFormProps) {
  const [values, setValues] = useState(initialValues)
  const [categories, setCategories] = useState(initialCategories)
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false)
  const [errors, setErrors] = useState<SubscriptionFormErrors>({})
  const [formError, setFormError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)
  // 날짜를 잘못 입력하면 DateInput이 직접 오류를 보여 주고 이전 값을 유지한다
  const [hasDateEntryError, setHasDateEntryError] = useState(false)

  const interval = parseInterval(values.cycleInterval)

  function change<K extends keyof SubscriptionFormValues>(field: K, value: SubscriptionFormValues[K]) {
    setValues((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: undefined }))
  }

  function status(field: keyof SubscriptionFormValues) {
    const message = errors[field]
    return message ? { type: 'error' as const, message } : undefined
  }

  function handleCategoryCreated(category: CategoryResponse) {
    setCategories((previous) => [...previous, category])
    change('categoryId', String(category.id))
    setIsCategoryDialogOpen(false)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isSaving) return

    setFormError(undefined)
    const result = validateSubscription(values)
    if ('errors' in result) {
      setErrors(result.errors)
      return
    }
    if (hasDateEntryError) return

    setErrors({})
    setIsSaving(true)
    try {
      await onSubmit(result.request)
    } catch (error) {
      if (error instanceof ApiError && error.fieldErrors.length > 0) {
        setErrors(Object.fromEntries(error.fieldErrors.map(({ field, message }) => [field, message])))
      } else {
        setFormError(error instanceof Error ? error.message : String(error))
      }
      setIsSaving(false)
    }
  }

  return (
    <PageLayout
      title={title}
      onBack={onBack}
      footer={
        <Button label="저장" type="submit" form={FORM_ID} variant="primary" size="lg" width="100%" isLoading={isSaving} />
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
        <FormLayout defaultOptionality="required">
          {formError && <Banner status="error" title="저장하지 못했습니다" description={formError} />}
          <TextInput
            label="이름"
            value={values.name}
            onChange={(value) => change('name', value)}
            status={status('name')}
            placeholder="넷플릭스"
            size="lg"
            isRequired
          />
          <TextInput
            label="금액 (원)"
            value={values.amount}
            onChange={(value) => change('amount', value)}
            status={status('amount')}
            placeholder="13500"
            inputMode="decimal"
            size="lg"
            isRequired
          />
          <Selector
            label="결제 주기"
            options={CYCLE_OPTIONS}
            value={values.billingCycle}
            onChange={(value) => change('billingCycle', value as BillingCycle)}
            status={status('billingCycle')}
            size="lg"
            isRequired
          />
          <TextInput
            label="간격"
            description={interval === null ? undefined : `${formatBillingCycle(values.billingCycle, interval)} 결제`}
            value={values.cycleInterval}
            onChange={(value) => change('cycleInterval', value)}
            status={status('cycleInterval')}
            inputMode="numeric"
            size="lg"
            isRequired
          />
          <DateInput
            label="첫 결제일"
            value={(values.startDate || undefined) as Parameters<typeof DateInput>[0]['value']}
            onChange={(value) => change('startDate', value ?? '')}
            onEntryErrorChange={(error) => setHasDateEntryError(error !== null)}
            status={status('startDate')}
            format={formatDate}
            size="lg"
            isRequired
          />
          <HStack gap={2} vAlign="end">
            <StackItem size="fill">
              <Selector
                label="카테고리"
                options={[
                  { value: UNCATEGORIZED, label: formatCategory(null) },
                  ...categories.map(({ id, name }) => ({ value: String(id), label: name })),
                ]}
                value={values.categoryId}
                onChange={(value) => change('categoryId', value)}
                size="lg"
              />
            </StackItem>
            <StackItem>
              <Button label="추가" aria-label="카테고리 추가" size="lg" onClick={() => setIsCategoryDialogOpen(true)} />
            </StackItem>
          </HStack>
        </FormLayout>
      </form>
      <CategoryCreateDialog
        isOpen={isCategoryDialogOpen}
        onClose={() => setIsCategoryDialogOpen(false)}
        onCreated={handleCategoryCreated}
      />
    </PageLayout>
  )
}
