import { EmptyState } from '@astryxdesign/core/EmptyState'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { getMonthlySummary } from '../api/subscriptions'
import { LoadError } from '../components/LoadError'
import { Loading } from '../components/Loading'
import { PageLayout } from '../components/PageLayout'
import { useFetch } from '../hooks/useFetch'
import { useGoBack } from '../hooks/useGoBack'
import { formatAmount, formatCategory, formatMonth } from '../utils/format'

export function MonthlySummaryPage() {
  const { data, error, reload } = useFetch(getMonthlySummary)
  const goBack = useGoBack('/')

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
          <VStack gap={1}>
            <Text color="secondary">총액</Text>
            <Text type="display-3" hasTabularNumbers>
              {formatAmount(data.totalAmount)}
            </Text>
          </VStack>
          <List hasDividers edge="flush">
            {data.categories.map(({ categoryId, categoryName, amount }) => (
              <ListItem
                key={categoryId ?? 'none'}
                label={formatCategory(categoryName)}
                endContent={
                  <Text weight="medium" hasTabularNumbers>
                    {formatAmount(amount)}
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
