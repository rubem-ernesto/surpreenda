import {
  EntityNotFoundDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { ReadyGiftStatus } from '../../domain/entities/ready-gift.entity';
import { ProductRepositoryPort } from '../ports/product-repository.port';

export async function validateReadyGiftProducts(params: {
  productIds: string[];
  targetStatus: ReadyGiftStatus;
  productRepository: ProductRepositoryPort;
}): Promise<void> {
  const products = await params.productRepository.findByIds(params.productIds);
  const productsById = new Map(products.map((product) => [product.id, product]));

  for (const productId of params.productIds) {
    const product = productsById.get(productId);
    if (!product) {
      throw new EntityNotFoundDomainException('Product', productId);
    }
    if (product.isArchived()) {
      throw new ValidationDomainException(
        `Archived product (${product.id}) cannot be added to a ReadyGift.`,
        'ARCHIVED_PRODUCT_IN_READY_GIFT',
      );
    }
    if (params.targetStatus === ReadyGiftStatus.PUBLISHED && !product.isAvailable()) {
      throw new ValidationDomainException(
        `Cannot publish ReadyGift because product (${product.id}) is not available.`,
        'UNAVAILABLE_PRODUCT_IN_PUBLISHED_READY_GIFT',
      );
    }
  }
}
