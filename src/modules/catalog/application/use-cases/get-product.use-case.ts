import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ProductOutput,
  toProductOutput,
} from '../mappers/catalog-output.mapper';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/product-repository.port';

@Injectable()
export class GetProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  public async execute(
    id: string,
    options?: { excludeArchived?: boolean; availableForSale?: boolean },
  ): Promise<ProductOutput> {
    const product = await this.productRepository.findById(id);
    if (!product || (options?.excludeArchived && product.isArchived()) ||
      (options?.availableForSale && (!product.isAvailable() || !product.isIndividuallySellable))) {
      throw new EntityNotFoundDomainException('Product', id);
    }

    return toProductOutput(product);
  }
}
