import { Inject, Injectable } from '@nestjs/common';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import { ID_GENERATOR_PORT, IdGeneratorPort } from '../../../../shared/application/ports/id-generator.port';
import { EntityNotFoundDomainException, ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { PRODUCT_REPOSITORY_PORT, ProductRepositoryPort } from '../../../catalog/application/ports/product-repository.port';
import { READY_GIFT_REPOSITORY_PORT, ReadyGiftRepositoryPort } from '../../../catalog/application/ports/ready-gift-repository.port';
import { buildCartOutput, getOrCreateCart } from '../helpers/cart-helpers';
import { CART_REPOSITORY_PORT, CartRepositoryPort } from '../ports/cart-repository.port';
import { CUSTOM_GIFT_REPOSITORY_PORT, CustomGiftRepositoryPort } from '../ports/custom-gift-repository.port';

@Injectable()
export class AddProductToCartUseCase {
  constructor(
    @Inject(CART_REPOSITORY_PORT) private readonly carts: CartRepositoryPort,
    @Inject(CUSTOM_GIFT_REPOSITORY_PORT) private readonly customGifts: CustomGiftRepositoryPort,
    @Inject(READY_GIFT_REPOSITORY_PORT) private readonly readyGifts: ReadyGiftRepositoryPort,
    @Inject(PRODUCT_REPOSITORY_PORT) private readonly products: ProductRepositoryPort,
    @Inject(ID_GENERATOR_PORT) private readonly ids: IdGeneratorPort,
    @Inject(CLOCK_PORT) private readonly clock: ClockPort,
  ) {}

  async execute(input: { userId: string; productId: string; quantity: number }) {
    const product = await this.products.findById(input.productId);
    if (!product) throw new EntityNotFoundDomainException('Product', input.productId);
    if (!product.isAvailable() || !product.isIndividuallySellable) {
      throw new ValidationDomainException('Product is unavailable for sale.', 'PRODUCT_NOT_FOR_SALE');
    }
    const cart = await getOrCreateCart({
      userId: input.userId, cartRepository: this.carts, idGenerator: this.ids, clock: this.clock,
    });
    cart.addProductItem({ itemId: this.ids.generate(), productId: product.id,
      quantity: input.quantity, now: this.clock.now() });
    await this.carts.save(cart);
    return buildCartOutput({ cart, productRepository: this.products,
      readyGiftRepository: this.readyGifts, customGiftRepository: this.customGifts });
  }
}
