import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ProductOutput,
  toProductOutput,
} from '../mappers/catalog-output.mapper';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductFilters,
  ProductRepositoryPort,
} from '../ports/product-repository.port';

@Injectable()
export class ListProductsUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  public async execute(
    page?: number,
    limit?: number,
    filters?: ProductFilters,
  ): Promise<PaginatedResult<ProductOutput>> {
    if (
      filters?.minPrice !== undefined &&
      filters?.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice
    ) {
      throw new ValidationDomainException(
        'minPrice cannot be greater than maxPrice.',
        'INVALID_PRICE_RANGE',
      );
    }

    const pagination = normalizePagination(page, limit);
    const result = await this.productRepository.findMany(pagination, filters);

    return {
      ...result,
      items: result.items.map(toProductOutput),
    };
  }
}
