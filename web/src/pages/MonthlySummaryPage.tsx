import { EmptyState } from '@astryxdesign/core/EmptyState'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { getMonthlySummary } from '../api/subscriptions'
import { CategoryRatioBar } from '../components/CategoryRatioBar'
import { LoadError } from '../components/LoadError'
import { Loading } from '../components/Loading'
import { PageLayout } from '../components/PageLayout'
import { useFetch } from '../hooks/useFetch'
import { useGoBack } from '../hooks/useGoBack'
import { getCategoryColor } from '../utils/categoryColor'
import { formatAmount, formatCategory, formatMonth } from '../utils/format'
import { calculateCategoryShares } from '../utils/subscriptionSchedule'

export function MonthlySummaryPage() {
  const { data, error, reload } = useFetch(getMonthlySummary)
  const goBack = useGoBack('/')

  const shares = data ? calculateCategoryShares(data.categories, data.totalAmount) : []

  return (
    <PageLayout title={data ? `${formatMonth(data.month)} 결제 합계` : '결제 합계'} onBack={goBack}>
      {error ? (
        <LoadError error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.categories.length === 0 ? (
        <EmptyState headingLevel={2} title="이번 달에는 결제가 없습니다" />
      ) : (
        <VStack gap={4}>
          <Text type="display-3" weight="bold" hasTabularNumbers wordBreak="break-word">
            {formatAmount(data.totalAmount)}
          </Text>

          <CategoryRatioBar shares={shares} />

          <List hasDividers edge="flush">
            {shares.map((share) => (
              <ListItem
                key={share.categoryId ?? 'none'}
                startContent={
                  <VStack
                    width={12}
                    height={12}
                    aria-hidden="true"
                    style={{
                      flexShrink: 0,
                      borderRadius: 'calc(var(--radius-inner) / 2)',
                      backgroundColor: getCategoryColor(share.categoryId).solid,
                    }}
                  />
                }
                label={
                  <Text weight="semibold" maxLines={2} wordBreak="break-word">
                    {formatCategory(share.categoryName)}
                  </Text>
                }
                description={share.percentLabel}
                endContent={
                  <Text
                    weight="semibold"
                    hasTabularNumbers
                    style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    {formatAmount(share.amount)}
                  </Text>
                }
              />
            ))}
          </List>
        </VStack>
      )}
    </PageLayout>
  )
}
