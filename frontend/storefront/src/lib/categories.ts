import { apiRequest } from './api';
import type { Category, PaginatedResult } from './types';

export async function loadCategories(): Promise<Category[]> {
  const items: Category[] = [];
  let page = 1;
  let pages = 1;
  do {
    const result = await apiRequest<PaginatedResult<Category>>('/categories', { query: { page, limit: 100 } });
    items.push(...(result.items ?? []));
    pages = result.totalPages ?? 1;
    page++;
  } while (page <= pages);
  return items;
}

export function rootCategoryId(id: string, categories: Category[]): string {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const visited = new Set<string>();
  let current = byId.get(id);
  while (current?.parentId && !visited.has(current.id)) {
    visited.add(current.id);
    current = byId.get(current.parentId);
  }
  return current?.id ?? '';
}

export function categoryPath(category: Category, categories: Category[]): string {
  const byId = new Map(categories.map((item) => [item.id, item]));
  const names: string[] = [];
  const seen = new Set<string>();
  let current: Category | undefined = category;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    names.unshift(current.name);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return names.join(' / ');
}
