import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import { ProductStatus } from '../../domain/entities/product.entity';
import {
  ProductOutput,
  toProductOutput,
} from '../mappers/catalog-output.mapper';
import {
  CATEGORY_REPOSITORY_PORT,
  CategoryRepositoryPort,
} from '../ports/category-repository.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/product-repository.port';

export interface UpdateProductInput {
  id: string;
  categoryId?: string;
  name?: string;
  description?: string;
  priceAmount?: number;
  priceCurrency?: string;
  status?: ProductStatus;
  isIndividuallySellable?: boolean;
  images?: Array<{
    cloudinaryPublicId?: string | null;
    url: string;
    altText?: string | null;
    sortOrder?: number;
  }>;
}

@Injectable()
export class UpdateProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(CATEGORY_REPOSITORY_PORT)
    private readonly categoryRepository: CategoryRepositoryPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: UpdateProductInput): Promise<ProductOutput> {
    const product = await this.productRepository.findById(input.id);
    if (!product) {
      throw new EntityNotFoundDomainException('Product', input.id);
    }

    if (input.categoryId !== undefined && input.categoryId !== product.categoryId) {
      const category = await this.categoryRepository.findById(input.categoryId);
      if (!category) {
        throw new EntityNotFoundDomainException('Category', input.categoryId);
      }
      if (!category.isActive) {
        throw new ValidationDomainException(
          'Cannot move a product into an inactive category.',
          'INACTIVE_CATEGORY',
        );
      }
    }

    product.update({
      categoryId: input.categoryId,
      name: input.name,
      description: input.description,
      priceAmount: input.priceAmount,
      priceCurrency: input.priceCurrency,
      status: input.status,
      isIndividuallySellable: input.isIndividuallySellable,
      images: input.images?.map((img, index) => ({
        id: this.idGenerator.generate(),
        cloudinaryPublicId: img.cloudinaryPublicId ?? null,
        url: img.url,
        altText: img.altText ?? null,
        sortOrder: img.sortOrder ?? index,
      })),
      now: this.clock.now(),
    });

    await this.productRepository.save(product);
    return toProductOutput(product);
  }
}
