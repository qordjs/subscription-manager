import { expect, test } from 'vitest'
import { getCategoryColor } from './categoryColor'

test('미분류는 회색 토큰을 반환한다', () => {
  const color = getCategoryColor(null)
  expect(color.solid).toBe('var(--color-data-neutral)')
  expect(color.surface).toBe('var(--color-background-gray)')
  expect(color.ink).toBe('var(--color-text-gray)')
  expect(getCategoryColor(undefined)).toEqual(color)
})

test('같은 카테고리 id는 항상 같은 색을 반환한다', () => {
  expect(getCategoryColor(1)).toEqual(getCategoryColor(1))
  expect(getCategoryColor(2)).toEqual(getCategoryColor(2))
  expect(getCategoryColor(1)).not.toEqual(getCategoryColor(2))
})

test('카테고리 색에는 주황과 노랑을 쓰지 않는다', () => {
  for (let id = 0; id < 20; id++) {
    const { solid, surface, ink } = getCategoryColor(id)
    for (const token of [solid, surface, ink]) {
      expect(token).not.toContain('orange')
      expect(token).not.toContain('yellow')
    }
  }
})
