import { apiRequest } from './api';
import type { Category, PaginatedResult } from './types';

export async function loadAllCategories(): Promise<Category[]> {
  const categories: Category[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const result = await apiRequest<PaginatedResult<Category>>('/admin/categories', {
      auth: true,
      query: { page, limit: 100 },
    });
    categories.push(...(result.items ?? []));
    totalPages = result.totalPages ?? 1;
    page++;
  } while (page <= totalPages);
  return categories;
}
