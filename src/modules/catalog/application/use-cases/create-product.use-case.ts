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
import { STORE_EXISTENCE_PORT, StoreExistencePort } from '../ports/store-existence.port';
import { Product, ProductStatus } from '../../domain/entities/product.entity';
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

export interface CreateProductInput {
  storeId: string;
  categoryId: string;
  name: string;
  description: string;
  priceAmount: number;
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
export class CreateProductUseCase {
  constructor(
    @Inject(STORE_EXISTENCE_PORT) private readonly stores: StoreExistencePort,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(CATEGORY_REPOSITORY_PORT)
    private readonly categoryRepository: CategoryRepositoryPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: CreateProductInput): Promise<ProductOutput> {
    if (!input.storeId || !await this.stores.exists(input.storeId)) {
      throw new EntityNotFoundDomainException('Store', input.storeId);
    }
    const category = await this.categoryRepository.findById(input.categoryId);
    if (!category) {
      throw new EntityNotFoundDomainException('Category', input.categoryId);
    }

    if (!category.isActive) {
      throw new ValidationDomainException(
        'Cannot create a product in an inactive category.',
        'INACTIVE_CATEGORY',
      );
    }

    const now = this.clock.now();
    const product = Product.createNew({
      id: this.idGenerator.generate(),
      storeId: input.storeId,
      categoryId: category.id,
      name: input.name,
      description: input.description,
      priceAmount: input.priceAmount,
      priceCurrency: input.priceCurrency,
      status: input.status,
      isIndividuallySellable: input.isIndividuallySellable,
      images: (input.images ?? []).map((img, index) => ({
        id: this.idGenerator.generate(),
        cloudinaryPublicId: img.cloudinaryPublicId ?? null,
        url: img.url,
        altText: img.altText ?? null,
        sortOrder: img.sortOrder ?? index,
      })),
      now,
    });

    await this.productRepository.save(product);
    return toProductOutput(product);
  }
}
