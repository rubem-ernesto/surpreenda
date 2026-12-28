import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ReadyGiftOutput,
  toReadyGiftOutput,
} from '../mappers/catalog-output.mapper';
import {
  READY_GIFT_REPOSITORY_PORT,
  ReadyGiftFilters,
  ReadyGiftRepositoryPort,
} from '../ports/ready-gift-repository.port';

@Injectable()
export class ListReadyGiftsUseCase {
  constructor(
    @Inject(READY_GIFT_REPOSITORY_PORT)
    private readonly readyGiftRepository: ReadyGiftRepositoryPort,
  ) {}

  public async execute(
    page?: number,
    limit?: number,
    filters?: ReadyGiftFilters,
  ): Promise<PaginatedResult<ReadyGiftOutput>> {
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
    const result = await this.readyGiftRepository.findMany(pagination, filters);

    return {
      ...result,
      items: result.items.map(toReadyGiftOutput),
    };
  }
}
