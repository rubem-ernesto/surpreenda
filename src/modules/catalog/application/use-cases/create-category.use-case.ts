import { Inject, Injectable } from '@nestjs/common';
import { ConflictDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { Slug } from '../../../../shared/domain/value-objects/slug.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import { validateCategoryParent } from '../category-parent';
import { Category } from '../../domain/entities/category.entity';
import {
  CategoryOutput,
  toCategoryOutput,
} from '../mappers/catalog-output.mapper';
import {
  CATEGORY_REPOSITORY_PORT,
  CategoryRepositoryPort,
} from '../ports/category-repository.port';

export interface CreateCategoryInput {
  name: string;
  parentId?: string | null;
  description?: string | null;
}

@Injectable()
export class CreateCategoryUseCase {
  constructor(
    @Inject(CATEGORY_REPOSITORY_PORT)
    private readonly categoryRepository: CategoryRepositoryPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: CreateCategoryInput): Promise<CategoryOutput> {
    const slug = Slug.fromText(input.name);
    const existing = await this.categoryRepository.findBySlug(slug.value);
    if (existing) {
      throw new ConflictDomainException(
        'A category with this name already exists.',
        'CATEGORY_ALREADY_EXISTS',
      );
    }

    await validateCategoryParent(this.categoryRepository, input.parentId);
    const category = Category.createNew({
      id: this.idGenerator.generate(),
      name: input.name,
      parentId: input.parentId,
      description: input.description,
      now: this.clock.now(),
    });

    await this.categoryRepository.save(category);
    return toCategoryOutput(category);
  }
}
