import { Inject, Injectable } from '@nestjs/common';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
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
  getOrCreateCart,
} from '../helpers/cart-helpers';
import {
  CART_REPOSITORY_PORT,
  CartRepositoryPort,
} from '../ports/cart-repository.port';
import {
  CUSTOM_GIFT_REPOSITORY_PORT,
  CustomGiftRepositoryPort,
} from '../ports/custom-gift-repository.port';

@Injectable()
export class ClearCartUseCase {
  constructor(
    @Inject(CART_REPOSITORY_PORT)
    private readonly cartRepository: CartRepositoryPort,
    @Inject(CUSTOM_GIFT_REPOSITORY_PORT)
    private readonly customGiftRepository: CustomGiftRepositoryPort,
    @Inject(READY_GIFT_REPOSITORY_PORT)
    private readonly readyGiftRepository: ReadyGiftRepositoryPort,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(userId: string): Promise<CartOutput> {
    const cart = await getOrCreateCart({
      userId,
      cartRepository: this.cartRepository,
      idGenerator: this.idGenerator,
      clock: this.clock,
    });

    const removed = cart.clear(this.clock.now());
    const customGiftIds = removed
      .filter((item) => item.itemType === CartItemType.CUSTOM_GIFT && item.customGiftId)
      .map((item) => item.customGiftId as string);

    await this.transactionManager.run(async () => {
      await this.cartRepository.save(cart);
      if (customGiftIds.length > 0) {
        await this.customGiftRepository.deleteByIds(customGiftIds);
      }
    });

    return buildCartOutput({
      cart,
      readyGiftRepository: this.readyGiftRepository,
      customGiftRepository: this.customGiftRepository,
      productRepository: this.productRepository,
    });
  }
}
