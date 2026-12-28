import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import {
  CategoryOutput,
  toCategoryOutput,
} from '../mappers/catalog-output.mapper';
import {
  CATEGORY_REPOSITORY_PORT,
  CategoryFilters,
  CategoryRepositoryPort,
} from '../ports/category-repository.port';

@Injectable()
export class ListCategoriesUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY_PORT)
    private readonly categoryRepository: CategoryRepositoryPort,
  ) {}

  public async execute(
    page?: number,
    limit?: number,
    filters?: CategoryFilters,
  ): Promise<PaginatedResult<CategoryOutput>> {
    const pagination = normalizePagination(page, limit);
    const result = await this.categoryRepository.findMany(pagination, filters);

    return {
      ...result,
      items: result.items.map(toCategoryOutput),
    };
  }
}
