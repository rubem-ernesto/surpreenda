import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../../../catalog/application/ports/product-repository.port';
import {
  READY_GIFT_REPOSITORY_PORT,
  ReadyGiftRepositoryPort,
} from '../../../catalog/application/ports/ready-gift-repository.port';
import { CartItemType } from '../../domain/entities/cart.entity';
import {
  buildCartOutput,
  CartOutput,
  validateAndLoadCustomGiftProducts,
} from '../helpers/cart-helpers';
import {
  CART_REPOSITORY_PORT,
  CartRepositoryPort,
} from '../ports/cart-repository.port';
import {
  CUSTOM_GIFT_REPOSITORY_PORT,
  CustomGiftRepositoryPort,
} from '../ports/custom-gift-repository.port';

export interface UpdateCustomGiftInCartInput {
  userId: string;
  itemId: string;
  name?: string | null;
  items: Array<{ productId: string; quantity: number }>;
}

@Injectable()
export class UpdateCustomGiftInCartUseCase {
  constructor(
    @Inject(CART_REPOSITORY_PORT)
    private readonly cartRepository: CartRepositoryPort,
    @Inject(CUSTOM_GIFT_REPOSITORY_PORT)
    private readonly customGiftRepository: CustomGiftRepositoryPort,
    @Inject(READY_GIFT_REPOSITORY_PORT)
    private readonly readyGiftRepository: ReadyGiftRepositoryPort,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: UpdateCustomGiftInCartInput): Promise<CartOutput> {
    const cart = await this.cartRepository.findByUserId(input.userId);
    if (!cart) {
      throw new EntityNotFoundDomainException('Cart', input.userId);
    }

    const cartItem = cart.getItemOrThrow(input.itemId);
    if (cartItem.itemType !== CartItemType.CUSTOM_GIFT || !cartItem.customGiftId) {
      throw new ValidationDomainException(
        'The specified cart item is not a CustomGift.',
        'NOT_A_CUSTOM_GIFT',
      );
    }

    const customGift = await this.customGiftRepository.findById(
      cartItem.customGiftId,
    );
    if (!customGift) {
      throw new EntityNotFoundDomainException('CustomGift', cartItem.customGiftId);
    }
    if (customGift.userId !== input.userId) {
      throw new ForbiddenDomainException();
    }

    customGift.updateComposition({
      name: input.name,
      items: input.items,
      now: this.clock.now(),
    });

    await validateAndLoadCustomGiftProducts(
      customGift.items.map((item) => item.productId),
      this.productRepository,
    );

    await this.customGiftRepository.save(customGift);

    return buildCartOutput({
      cart,
      readyGiftRepository: this.readyGiftRepository,
      customGiftRepository: this.customGiftRepository,
      productRepository: this.productRepository,
    });
  }
}
