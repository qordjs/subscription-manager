import { useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { logout } from '../api/auth'
import { getMonthlySummary, getSubscriptions } from '../api/subscriptions'
import { CategoryAvatar } from '../components/CategoryAvatar'
import { LoadError } from '../components/LoadError'
import { Loading } from '../components/Loading'
import { PageLayout } from '../components/PageLayout'
import { PaymentTimelineBar } from '../components/PaymentTimelineBar'
import { useFetch } from '../hooks/useFetch'
import type { SubscriptionResponse } from '../types/subscription'
import type { MonthlySummaryResponse } from '../types/summary'
import { formatAmount, formatBillingCycle, formatDate, formatMonth, toDateString } from '../utils/format'
import {
  formatRelativeBillingDate,
  groupSubscriptions,
  summarizeDailyPayments,
} from '../utils/subscriptionSchedule'

function loadList() {
  return Promise.all([getSubscriptions(), getMonthlySummary()])
}

interface SubscriptionListPageProps {
  onLoggedOut: () => void
}

export function SubscriptionListPage({ onLoggedOut }: SubscriptionListPageProps) {
  const { data, error, reload } = useFetch(loadList)
  const [subscriptions, summary] = data ?? []
  const [today] = useState(() => toDateString(new Date()))
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string>()

  async function handleLogout() {
    if (isLoggingOut) return
    setLogoutError(undefined)
    setIsLoggingOut(true)
    try {
      await logout()
      onLoggedOut()
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : String(error))
      setIsLoggingOut(false)
    }
  }

  const sections = subscriptions
    ? (() => {
        const grouped = groupSubscriptions(subscriptions, today)
        return [
          { title: '7일 안에 결제', items: grouped.upcoming },
          { title: '그 이후', items: grouped.later },
          { title: '해지한 구독', items: grouped.canceled },
        ].filter((section) => section.items.length > 0)
      })()
    : []

  return (
    <PageLayout
      title="구독 관리"
      headerEnd={<Button label="로그아웃" variant="ghost" size="sm" isLoading={isLoggingOut} onClick={handleLogout} />}
      footer={<Button label="구독 등록" href="/subscriptions/new" variant="primary" size="lg" width="100%" />}
    >
      <VStack gap={5}>
        {logoutError && <Banner status="error" title="로그아웃하지 못했습니다" description={logoutError} role="alert" />}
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
          <>
            <TotalCard summary={summary} today={today} />
            {sections.map(({ title, items }) => (
              <VStack key={title} gap={1.5}>
                <Heading level={5} accessibilityLevel={2} color="secondary">
                  {title}
                </Heading>
                <List hasDividers edge="flush">
                  {items.map((subscription) => (
                    <SubscriptionRow key={subscription.id} subscription={subscription} today={today} />
                  ))}
                </List>
              </VStack>
            ))}
          </>
        )}
      </VStack>
    </PageLayout>
  )
}

function TotalCard({ summary, today }: { summary: MonthlySummaryResponse; today: string }) {
  const title = `${formatMonth(summary.month)} 결제 총액`
  const total = formatAmount(summary.totalAmount)
  const dailySummary = summarizeDailyPayments(summary.month, summary.dailyPayments, today)

  return (
    <ClickableCard variant="green" padding={4} label={`${title} ${total}, 카테고리별 합계 보기`} href="/summary">
      <VStack gap={3}>
        <VStack gap={0.5}>
          <HStack hAlign="between" vAlign="center" gap={2}>
            <Text color="inherit" type="supporting" style={{ opacity: 0.85 }}>
              {title}
            </Text>
            <Icon icon="chevronRight" size="sm" color="inherit" />
          </HStack>
          <Text color="inherit" type="display-3" weight="bold" hasTabularNumbers wordBreak="break-word">
            {total}
          </Text>
        </VStack>

        <PaymentTimelineBar summary={dailySummary} />

        <HStack hAlign="between" wrap="wrap" gap={2}>
          <HStack gap={1} vAlign="center">
            <Text color="inherit" type="supporting" style={{ opacity: 0.85 }}>
              지난 결제
            </Text>
            <Text color="inherit" type="supporting" weight="semibold" hasTabularNumbers>
              {formatAmount(dailySummary.pastAmount)}
            </Text>
          </HStack>
          <HStack gap={1} vAlign="center">
            <Text color="inherit" type="supporting" style={{ opacity: 0.85 }}>
              남은 결제
            </Text>
            <Text color="inherit" type="supporting" weight="semibold" hasTabularNumbers>
              {formatAmount(dailySummary.remainingAmount)}
            </Text>
          </HStack>
        </HStack>
      </VStack>
    </ClickableCard>
  )
}

function SubscriptionRow({ subscription, today }: { subscription: SubscriptionResponse; today: string }) {
  const { id, name, amount, billingCycle, cycleInterval, canceledAt, nextBillingDate, category } = subscription
  const isCanceled = subscription.status === 'CANCELED'
  const textColor = isCanceled ? 'secondary' : 'primary'
  const relativeDate = !isCanceled && nextBillingDate ? formatRelativeBillingDate(nextBillingDate, today) : null
  const dateLabel = isCanceled
    ? `해지됨 · ${formatDate(canceledAt ?? '')}`
    : (relativeDate?.text ?? '')
  const isImminent = relativeDate?.isImminent ?? false

  return (
    <ListItem
      href={`/subscriptions/${id}`}
      startContent={<CategoryAvatar name={name} categoryId={category?.id} size="md" />}
      label={
        <Text color={textColor} weight="semibold" maxLines={1} wordBreak="break-all">
          {name}
        </Text>
      }
      description={
        <Text type="supporting" color="secondary" maxLines={1}>
          {formatBillingCycle(billingCycle, cycleInterval)}
        </Text>
      }
      endContent={
        <VStack hAlign="end" gap={0} style={{ flexShrink: 0 }}>
          <Text
            color={textColor}
            weight="semibold"
            hasTabularNumbers
            justify="end"
            style={{ whiteSpace: 'nowrap' }}
          >
            {formatAmount(amount)}
          </Text>
          {dateLabel && (
            <Text
              type="supporting"
              weight="semibold"
              color={isImminent ? 'inherit' : 'secondary'}
              justify="end"
              style={
                isImminent
                  ? { color: 'var(--color-text-warning)', whiteSpace: 'nowrap' }
                  : { whiteSpace: 'nowrap' }
              }
            >
              {dateLabel}
            </Text>
          )}
        </VStack>
      }
    />
  )
}
