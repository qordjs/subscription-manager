import { useCallback } from 'react'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { useParams } from 'react-router'
import { getCategories } from '../api/categories'
import { getSubscription, updateSubscription } from '../api/subscriptions'
import { LoadError } from '../components/LoadError'
import { Loading } from '../components/Loading'
import { PageLayout } from '../components/PageLayout'
import { SubscriptionForm } from '../components/SubscriptionForm'
import { useFetch } from '../hooks/useFetch'
import { useGoBack } from '../hooks/useGoBack'
import type { SubscriptionRequest } from '../types/subscription'
import { UNCATEGORIZED } from '../utils/validateSubscription'

const TITLE = '구독 수정'

export function SubscriptionEditPage() {
  const id = Number(useParams().id)
  const { data, error, reload } = useFetch(
    useCallback(() => Promise.all([getSubscription(id), getCategories()]), [id]),
  )
  const [subscription, categories] = data ?? []
  const goBack = useGoBack(`/subscriptions/${id}`)

  async function handleSubmit(request: SubscriptionRequest) {
    await updateSubscription(id, request)
    goBack()
  }

  if (subscription?.status === 'ACTIVE' && categories) {
    return (
      <SubscriptionForm
        title={TITLE}
        initialValues={{
          name: subscription.name,
          amount: String(subscription.amount),
          billingCycle: subscription.billingCycle,
          cycleInterval: String(subscription.cycleInterval),
          startDate: subscription.startDate,
          categoryId: subscription.category ? String(subscription.category.id) : UNCATEGORIZED,
        }}
        initialCategories={categories}
        onBack={goBack}
        onSubmit={handleSubmit}
      />
    )
  }

  return (
    <PageLayout title={TITLE} onBack={goBack}>
      {error ? (
        <LoadError error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <EmptyState headingLevel={2} title="해지된 구독은 수정할 수 없습니다" />
      )}
    </PageLayout>
  )
}
