import { Prisma } from '@prisma/client';

export type CatalogSortBy = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export function buildPriceFilter(
  minPrice?: number,
  maxPrice?: number,
): Prisma.IntFilter | undefined {
  if (minPrice === undefined && maxPrice === undefined) {
    return undefined;
  }
  return {
    ...(minPrice !== undefined ? { gte: minPrice } : {}),
    ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
  };
}

export function buildCatalogOrderBy(
  sortBy?: CatalogSortBy,
): { createdAt?: 'desc' | 'asc'; priceAmount?: 'asc' | 'desc'; name?: 'asc' | 'desc' } {
  switch (sortBy) {
    case 'price_asc':
      return { priceAmount: 'asc' };
    case 'price_desc':
      return { priceAmount: 'desc' };
    case 'name_asc':
      return { name: 'asc' };
    case 'newest':
    default:
      return { createdAt: 'desc' };
  }
}
