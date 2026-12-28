import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import { Product, ProductStatus } from '../../domain/entities/product.entity';

export const PRODUCT_REPOSITORY_PORT = Symbol('PRODUCT_REPOSITORY_PORT');

export type ProductSortBy = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export interface ProductFilters {
  storeId?: string;
  activeStoresOnly?: boolean;
  categoryId?: string;
  exactCategory?: boolean;
  status?: ProductStatus;
  excludeArchived?: boolean;
  isIndividuallySellable?: boolean;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sortBy?: ProductSortBy;
}

export interface ProductRepositoryPort {
  save(product: Product): Promise<void>;
  findById(id: string): Promise<Product | null>;
  findByIds(ids: string[]): Promise<Product[]>;
  findMany(
    pagination: PaginationParams,
    filters?: ProductFilters,
  ): Promise<PaginatedResult<Product>>;
}
