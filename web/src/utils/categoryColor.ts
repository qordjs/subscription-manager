export interface CategoryColorTokens {
  /** 합계 막대, 목록 색 점용 (Astryx 범주 데이터 토큰) */
  solid: string
  /** 첫 글자 아이콘 배경 (라이트·다크 자동 대응) */
  surface: string
  /** 첫 글자 아이콘 글자색 (4.5:1 이상 대비) */
  ink: string
}

/**
 * 주황·노랑은 '오늘'과 임박한 결제 전용으로 남기고,
 * Astryx 테마의 범주 색 7종을 순환해 배정한다.
 */
const CATEGORY_PALETTE: readonly CategoryColorTokens[] = [
  {
    solid: 'var(--color-data-categorical-blue)',
    surface: 'var(--color-background-blue)',
    ink: 'var(--color-text-blue)',
  },
  {
    solid: 'var(--color-data-categorical-pink)',
    surface: 'var(--color-background-pink)',
    ink: 'var(--color-text-pink)',
  },
  {
    solid: 'var(--color-data-categorical-teal)',
    surface: 'var(--color-background-teal)',
    ink: 'var(--color-text-teal)',
  },
  {
    solid: 'var(--color-data-categorical-purple)',
    surface: 'var(--color-background-purple)',
    ink: 'var(--color-text-purple)',
  },
  {
    solid: 'var(--color-data-categorical-cyan)',
    surface: 'var(--color-background-cyan)',
    ink: 'var(--color-text-cyan)',
  },
  {
    solid: 'var(--color-data-categorical-red)',
    surface: 'var(--color-background-red)',
    ink: 'var(--color-text-red)',
  },
  {
    solid: 'var(--color-data-categorical-green)',
    surface: 'var(--color-background-green)',
    ink: 'var(--color-text-green)',
  },
]

const UNCATEGORIZED_COLOR: CategoryColorTokens = {
  solid: 'var(--color-data-neutral)',
  surface: 'var(--color-background-gray)',
  ink: 'var(--color-text-gray)',
}

/**
 * 카테고리 id로 항상 같은 색 토큰 묶음을 반환한다.
 * 미분류(null/undefined)는 회색을 반환한다.
 */
export function getCategoryColor(categoryId: number | null | undefined): CategoryColorTokens {
  if (categoryId == null) {
    return UNCATEGORIZED_COLOR
  }
  const index = ((Math.trunc(categoryId) - 1) % CATEGORY_PALETTE.length + CATEGORY_PALETTE.length) % CATEGORY_PALETTE.length
  return CATEGORY_PALETTE[index]
}
