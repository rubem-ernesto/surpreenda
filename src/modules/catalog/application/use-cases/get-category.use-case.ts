import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  CategoryOutput,
  toCategoryOutput,
} from '../mappers/catalog-output.mapper';
import {
  CATEGORY_REPOSITORY_PORT,
  CategoryRepositoryPort,
} from '../ports/category-repository.port';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class GetCategoryUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY_PORT)
    private readonly categoryRepository: CategoryRepositoryPort,
  ) {}

  public async execute(
    idOrSlug: string,
    options?: { activeOnly?: boolean },
  ): Promise<CategoryOutput> {
    const category = UUID_REGEX.test(idOrSlug)
      ? await this.categoryRepository.findById(idOrSlug)
      : await this.categoryRepository.findBySlug(idOrSlug);

    if (!category || (options?.activeOnly && !category.isActive)) {
      throw new EntityNotFoundDomainException('Category', idOrSlug);
    }

    return toCategoryOutput(category);
  }
}
