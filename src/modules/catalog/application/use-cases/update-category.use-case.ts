import { Inject, Injectable } from '@nestjs/common';
import {
  ConflictDomainException,
  EntityNotFoundDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { validateCategoryParent } from '../category-parent';
import { Slug } from '../../../../shared/domain/value-objects/slug.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  CategoryOutput,
  toCategoryOutput,
} from '../mappers/catalog-output.mapper';
import {
  CATEGORY_REPOSITORY_PORT,
  CategoryRepositoryPort,
} from '../ports/category-repository.port';

export interface UpdateCategoryInput {
  id: string;
  parentId?: string | null;
  name?: string;
  description?: string | null;
  isActive?: boolean;
}

@Injectable()
export class UpdateCategoryUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY_PORT)
    private readonly categoryRepository: CategoryRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: UpdateCategoryInput): Promise<CategoryOutput> {
    const category = await this.categoryRepository.findById(input.id);
    if (!category) {
      throw new EntityNotFoundDomainException('Category', input.id);
    }

    if (input.name !== undefined) {
      const nextSlug = Slug.fromText(input.name).value;
      const existing = await this.categoryRepository.findBySlug(nextSlug);
      if (existing && existing.id !== category.id) {
        throw new ConflictDomainException(
          'A category with this name already exists.',
          'CATEGORY_ALREADY_EXISTS',
        );
      }
    }

    if (input.parentId !== undefined) {
      await validateCategoryParent(this.categoryRepository, input.parentId, category.id);
    }
    category.update({
      parentId: input.parentId,
      name: input.name,
      description: input.description,
      isActive: input.isActive,
      now: this.clock.now(),
    });

    await this.categoryRepository.save(category);
    return toCategoryOutput(category);
  }
}
