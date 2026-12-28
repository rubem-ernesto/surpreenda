import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import { ReadyGift, ReadyGiftStatus } from '../../domain/entities/ready-gift.entity';

export const READY_GIFT_REPOSITORY_PORT = Symbol('READY_GIFT_REPOSITORY_PORT');

export type ReadyGiftSortBy = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export interface ReadyGiftFilters {
  status?: ReadyGiftStatus;
  excludeArchived?: boolean;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  productId?: string;
  sortBy?: ReadyGiftSortBy;
}

export interface ReadyGiftRepositoryPort {
  save(readyGift: ReadyGift): Promise<void>;
  findById(id: string): Promise<ReadyGift | null>;
  findBySlug(slug: string): Promise<ReadyGift | null>;
  findMany(
    pagination: PaginationParams,
    filters?: ReadyGiftFilters,
  ): Promise<PaginatedResult<ReadyGift>>;
}
