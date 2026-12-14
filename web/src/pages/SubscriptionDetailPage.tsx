import { useCallback, useState } from 'react'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { StackItem } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { useParams } from 'react-router'
import { cancelSubscription, getSubscription } from '../api/subscriptions'
import { CategoryAvatar } from '../components/CategoryAvatar'
import { LoadError } from '../components/LoadError'
import { Loading } from '../components/Loading'
import { PageLayout } from '../components/PageLayout'
import { useFetch } from '../hooks/useFetch'
import { useGoBack } from '../hooks/useGoBack'
import { formatAmount, formatBillingCycle, formatCategory, formatDate, toDateString } from '../utils/format'
import { formatFullDateWithWeekday, formatNextBillingNotice } from '../utils/subscriptionSchedule'

export function SubscriptionDetailPage() {
  const id = Number(useParams().id)
  const { data, error, reload, setData } = useFetch(useCallback(() => getSubscription(id), [id]))
  const goBack = useGoBack('/')
  const [today] = useState(() => toDateString(new Date()))
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isCanceling, setIsCanceling] = useState(false)
  const [cancelError, setCancelError] = useState<string>()

  async function handleCancel() {
    setCancelError(undefined)
    setIsCanceling(true)
    try {
      setData(await cancelSubscription(id))
    } catch (error) {
      setCancelError(error instanceof Error ? error.message : String(error))
    } finally {
      setIsCanceling(false)
      setIsDialogOpen(false)
    }
  }

  const nextBillingNotice =
    data?.status === 'ACTIVE' && data.nextBillingDate
      ? formatNextBillingNotice(data.nextBillingDate, today)
      : null

  return (
    <PageLayout
      title="구독 상세"
      onBack={goBack}
      footer={
        data?.status === 'ACTIVE' && (
          <HStack gap={2}>
            <StackItem style={{ flex: 1 }}>
              <Button label="해지" variant="destructive" size="lg" width="100%" onClick={() => setIsDialogOpen(true)} />
            </StackItem>
            <StackItem style={{ flex: 2 }}>
              <Button label="수정" href={`/subscriptions/${id}/edit`} variant="primary" size="lg" width="100%" />
            </StackItem>
          </HStack>
        )
      }
    >
      {error ? (
        <LoadError error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : (
        <VStack gap={5}>
          {cancelError && <Banner status="error" title="해지하지 못했습니다" description={cancelError} />}

          <HStack gap={3} vAlign="center">
            <CategoryAvatar name={data.name} categoryId={data.category?.id} size="lg" />
            <StackItem size="fill" style={{ minWidth: 0 }}>
              <VStack gap={0.5}>
                <Heading level={3} accessibilityLevel={2} wordBreak="break-word">
                  {data.name}
                </Heading>
                <Text type="display-3" weight="bold" hasTabularNumbers wordBreak="break-word">
                  {formatAmount(data.amount)}
                </Text>
              </VStack>
            </StackItem>
          </HStack>

          {nextBillingNotice ? (
            <VStack
              padding={4}
              gap={0.5}
              style={{
                borderRadius: 'var(--radius-container)',
                backgroundColor: nextBillingNotice.isImminent
                  ? 'var(--color-warning-muted)'
                  : 'var(--color-background-muted)',
                color: nextBillingNotice.isImminent
                  ? 'var(--color-on-warning-muted)'
                  : 'var(--color-text-primary)',
              }}
            >
              <Text color="inherit" weight="semibold">
                {nextBillingNotice.headline}
              </Text>
              <Text
                color={nextBillingNotice.isImminent ? 'inherit' : 'secondary'}
                type="supporting"
              >
                {nextBillingNotice.dateText}
              </Text>
            </VStack>
          ) : (
            <VStack
              padding={4}
              gap={0.5}
              style={{
                borderRadius: 'var(--radius-container)',
                backgroundColor: 'var(--color-background-muted)',
              }}
            >
              <Text color="secondary" weight="semibold">
                해지된 구독이에요
              </Text>
              {data.canceledAt && (
                <Text color="secondary" type="supporting">
                  {formatFullDateWithWeekday(data.canceledAt)}에 해지됨
                </Text>
              )}
            </VStack>
          )}

          <MetadataList>
            <MetadataListItem label="결제 주기">
              {formatBillingCycle(data.billingCycle, data.cycleInterval)}
            </MetadataListItem>
            <MetadataListItem label="카테고리">
              <Text wordBreak="break-word">{formatCategory(data.category?.name)}</Text>
            </MetadataListItem>
            <MetadataListItem label="첫 결제일">{formatDate(data.startDate)}</MetadataListItem>
            <MetadataListItem label="상태">{data.status === 'ACTIVE' ? '이용 중' : '해지됨'}</MetadataListItem>
            {data.nextBillingDate && (
              <MetadataListItem label="다음 결제일">{formatDate(data.nextBillingDate)}</MetadataListItem>
            )}
            {data.canceledAt && <MetadataListItem label="해지일">{formatDate(data.canceledAt)}</MetadataListItem>}
          </MetadataList>

          <AlertDialog
            isOpen={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            title={`${data.name} 구독을 해지할까요?`}
            description="해지하면 되돌리거나 수정할 수 없습니다."
            actionLabel="해지하기"
            cancelLabel="닫기"
            onAction={handleCancel}
            isActionLoading={isCanceling}
          />
        </VStack>
      )}
    </PageLayout>
  )
}
