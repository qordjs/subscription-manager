import { HStack } from '@astryxdesign/core/HStack'
import { getCategoryColor } from '../utils/categoryColor'
import { formatCategory } from '../utils/format'
import type { CategoryShare } from '../utils/subscriptionSchedule'

interface CategoryRatioBarProps {
  shares: CategoryShare[]
}

/** 카테고리별 결제 금액 비율 가로 막대 */
export function CategoryRatioBar({ shares }: CategoryRatioBarProps) {
  const visibleShares = shares.filter((share) => share.amount > 0)
  if (visibleShares.length === 0) return null

  const ariaLabel = visibleShares
    .map((share) => `${formatCategory(share.categoryName)} ${share.percentLabel}`)
    .join(', ')

  return (
    <HStack gap={0.5} height={16} width="100%" role="img" aria-label={ariaLabel}>
      {visibleShares.map((share) => (
        <HStack
          key={share.categoryId ?? 'none'}
          height="100%"
          aria-hidden="true"
          style={{
            flexGrow: share.amount,
            flexShrink: 1,
            flexBasis: 0,
            minWidth: 4,
            borderRadius: 'calc(var(--radius-inner) / 2)',
            backgroundColor: getCategoryColor(share.categoryId).solid,
          }}
        />
      ))}
    </HStack>
  )
}
