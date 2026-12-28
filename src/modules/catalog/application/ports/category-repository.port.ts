import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import { Category } from '../../domain/entities/category.entity';

export const CATEGORY_REPOSITORY_PORT = Symbol('CATEGORY_REPOSITORY_PORT');

export interface CategoryFilters {
  isActive?: boolean;
  search?: string;
}

export interface CategoryRepositoryPort {
  save(category: Category): Promise<void>;
  findById(id: string): Promise<Category | null>;
  findBySlug(slug: string): Promise<Category | null>;
  findMany(
    pagination: PaginationParams,
    filters?: CategoryFilters,
  ): Promise<PaginatedResult<Category>>;
}
