import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ProductOutput,
  toProductOutput,
} from '../mappers/catalog-output.mapper';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../ports/product-repository.port';

@Injectable()
export class ArchiveProductUseCase {
  constructor(
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(id: string): Promise<ProductOutput> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new EntityNotFoundDomainException('Product', id);
    }

    product.archive(this.clock.now());
    await this.productRepository.save(product);
    return toProductOutput(product);
  }
}
