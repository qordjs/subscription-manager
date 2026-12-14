import { Center } from '@astryxdesign/core/Center'
import { Text } from '@astryxdesign/core/Text'
import { getCategoryColor } from '../utils/categoryColor'
import { getInitialLetter } from '../utils/subscriptionSchedule'

interface CategoryAvatarProps {
  name: string
  categoryId: number | null | undefined
  size?: 'md' | 'lg'
}

/** 구독 이름의 첫 글자와 카테고리 색으로 만드는 아이콘 */
export function CategoryAvatar({ name, categoryId, size = 'md' }: CategoryAvatarProps) {
  const color = getCategoryColor(categoryId)
  const dimension = size === 'lg' ? 54 : 38
  const radius = size === 'lg' ? 'var(--radius-container)' : 'var(--radius-element)'

  return (
    <Center
      width={dimension}
      height={dimension}
      aria-hidden="true"
      style={{
        flexShrink: 0,
        borderRadius: radius,
        backgroundColor: color.surface,
        color: color.ink,
      }}
    >
      <Text color="inherit" weight="bold" size={size === 'lg' ? 'xl' : 'base'}>
        {getInitialLetter(name)}
      </Text>
    </Center>
  )
}
