import { Button } from '@astryxdesign/core/Button'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { List, ListItem } from '@astryxdesign/core/List'
import { StackItem } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { getMonthlySummary, getSubscriptions } from '../api/subscriptions'
import { LoadError } from '../components/LoadError'
import { Loading } from '../components/Loading'
import { PageLayout } from '../components/PageLayout'
import { useFetch } from '../hooks/useFetch'
import type { SubscriptionResponse } from '../types/subscription'
import type { MonthlySummaryResponse } from '../types/summary'
import { formatAmount, formatBillingCycle, formatDate, formatMonth } from '../utils/format'

function loadList() {
  return Promise.all([getSubscriptions(), getMonthlySummary()])
}

export function SubscriptionListPage() {
  const { data, error, reload } = useFetch(loadList)
  const [subscriptions, summary] = data ?? []

  return (
    <PageLayout
      title="구독 관리"
      footer={<Button label="구독 등록" href="/subscriptions/new" variant="primary" size="lg" width="100%" />}
    >
      {error ? (
        <LoadError error={error} onRetry={reload} />
      ) : !subscriptions || !summary ? (
        <Loading />
      ) : subscriptions.length === 0 ? (
        <EmptyState
          headingLevel={2}
          title="아직 등록한 구독이 없습니다"
          description="등록하면 다음 결제일을 볼 수 있습니다."
        />
      ) : (
        <VStack gap={4}>
          <TotalCard summary={summary} />
          <List hasDividers edge="flush">
            {subscriptions.map((subscription) => (
              <SubscriptionRow key={subscription.id} subscription={subscription} />
            ))}
          </List>
        </VStack>
      )}
    </PageLayout>
  )
}

function TotalCard({ summary }: { summary: MonthlySummaryResponse }) {
  const title = `${formatMonth(summary.month)} 결제 총액`
  const total = formatAmount(summary.totalAmount)

  return (
    <ClickableCard label={`${title} ${total}, 카테고리별 합계 보기`} href="/summary">
      <HStack gap={2} vAlign="center">
        <StackItem size="fill">
          <VStack gap={1}>
            <Text color="secondary">{title}</Text>
            <Text type="display-3" hasTabularNumbers>
              {total}
            </Text>
          </VStack>
        </StackItem>
        <Icon icon="chevronRight" color="secondary" />
      </HStack>
    </ClickableCard>
  )
}

function SubscriptionRow({ subscription }: { subscription: SubscriptionResponse }) {
  const { id, name, amount, billingCycle, cycleInterval, canceledAt, nextBillingDate } = subscription
  const isCanceled = subscription.status === 'CANCELED'
  const color = isCanceled ? 'secondary' : 'primary'

  return (
    <ListItem
      href={`/subscriptions/${id}`}
      label={
        <Text color={color} weight="medium" maxLines={1}>
          {name}
        </Text>
      }
      description={
        isCanceled
          ? `해지됨 · ${formatDate(canceledAt ?? '')}`
          : `${formatBillingCycle(billingCycle, cycleInterval)} · 다음 결제 ${formatDate(nextBillingDate ?? '')}`
      }
      endContent={
        <Text color={color} weight="medium" hasTabularNumbers>
          {formatAmount(amount)}
        </Text>
      }
    />
  )
}
