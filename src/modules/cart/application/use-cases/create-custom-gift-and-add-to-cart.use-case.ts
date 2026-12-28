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
  LETTER_TEMPLATE_REPOSITORY_PORT,
  LetterTemplateRepositoryPort,
} from '../../../catalog/application/ports/letter-template-repository.port';
import {
  PRODUCT_REPOSITORY_PORT,
  ProductRepositoryPort,
} from '../../../catalog/application/ports/product-repository.port';
import {
  READY_GIFT_REPOSITORY_PORT,
  ReadyGiftRepositoryPort,
} from '../../../catalog/application/ports/ready-gift-repository.port';
import { CustomGift } from '../../domain/entities/custom-gift.entity';
import {
  buildCartOutput,
  CartOutput,
  getOrCreateCart,
  validateActiveLetterTemplate,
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

export interface CreateCustomGiftAndAddToCartInput {
  userId: string;
  name?: string | null;
  items: Array<{ productId: string; quantity: number }>;
  quantity?: number;
  letterTemplateId?: string | null;
  customMessage?: string | null;
}

@Injectable()
export class CreateCustomGiftAndAddToCartUseCase {
  constructor(
    @Inject(CART_REPOSITORY_PORT)
    private readonly cartRepository: CartRepositoryPort,
    @Inject(CUSTOM_GIFT_REPOSITORY_PORT)
    private readonly customGiftRepository: CustomGiftRepositoryPort,
    @Inject(READY_GIFT_REPOSITORY_PORT)
    private readonly readyGiftRepository: ReadyGiftRepositoryPort,
    @Inject(PRODUCT_REPOSITORY_PORT)
    private readonly productRepository: ProductRepositoryPort,
    @Inject(LETTER_TEMPLATE_REPOSITORY_PORT)
    private readonly letterTemplateRepository: LetterTemplateRepositoryPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    input: CreateCustomGiftAndAddToCartInput,
  ): Promise<CartOutput> {
    const now = this.clock.now();
    const customGift = CustomGift.createNew({
      id: this.idGenerator.generate(),
      userId: input.userId,
      name: input.name,
      items: input.items,
      now,
    });

    await validateAndLoadCustomGiftProducts(
      customGift.items.map((item) => item.productId),
      this.productRepository,
    );
    await validateActiveLetterTemplate(
      input.letterTemplateId,
      this.letterTemplateRepository,
    );

    const cart = await this.transactionManager.run(async () => {
      const targetCart = await getOrCreateCart({
        userId: input.userId,
        cartRepository: this.cartRepository,
        idGenerator: this.idGenerator,
        clock: this.clock,
      });

      await this.customGiftRepository.save(customGift);

      targetCart.addCustomGiftItem({
        itemId: this.idGenerator.generate(),
        customGiftId: customGift.id,
        quantity: input.quantity ?? 1,
        letterTemplateId: input.letterTemplateId ?? null,
        customMessage: input.customMessage ?? null,
        now,
      });

      await this.cartRepository.save(targetCart);
      return targetCart;
    });

    return buildCartOutput({
      cart,
      readyGiftRepository: this.readyGiftRepository,
      customGiftRepository: this.customGiftRepository,
      productRepository: this.productRepository,
    });
  }
}
