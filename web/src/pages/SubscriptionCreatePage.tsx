import { useState } from 'react'
import { getCategories } from '../api/categories'
import { createSubscription } from '../api/subscriptions'
import { LoadError } from '../components/LoadError'
import { Loading } from '../components/Loading'
import { PageLayout } from '../components/PageLayout'
import { SubscriptionForm } from '../components/SubscriptionForm'
import { useFetch } from '../hooks/useFetch'
import { useGoBack } from '../hooks/useGoBack'
import type { SubscriptionRequest } from '../types/subscription'
import { toDateString } from '../utils/format'
import { type SubscriptionFormValues, UNCATEGORIZED } from '../utils/validateSubscription'

const TITLE = '구독 등록'

export function SubscriptionCreatePage() {
  const { data: categories, error, reload } = useFetch(getCategories)
  const goBack = useGoBack('/')
  const [initialValues] = useState<SubscriptionFormValues>(() => ({
    name: '',
    amount: '',
    billingCycle: 'MONTHLY',
    cycleInterval: '1',
    startDate: toDateString(new Date()),
    categoryId: UNCATEGORIZED,
  }))

  async function handleSubmit(request: SubscriptionRequest) {
    await createSubscription(request)
    goBack()
  }

  if (categories) {
    return (
      <SubscriptionForm
        title={TITLE}
        initialValues={initialValues}
        initialCategories={categories}
        onBack={goBack}
        onSubmit={handleSubmit}
      />
    )
  }

  return (
    <PageLayout title={TITLE} onBack={goBack}>
      {error ? <LoadError error={error} onRetry={reload} /> : <Loading />}
    </PageLayout>
  )
}
