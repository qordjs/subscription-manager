import type { CategoryRequest, CategoryResponse } from '../types/category'
import { request } from './client'

const BASE_PATH = '/api/categories'

export function getCategories() {
  return request<CategoryResponse[]>(BASE_PATH)
}

export function createCategory(body: CategoryRequest) {
  return request<CategoryResponse>(BASE_PATH, { method: 'POST', body })
}
