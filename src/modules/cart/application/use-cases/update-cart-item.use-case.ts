import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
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
import {
  buildCartOutput,
  CartOutput,
  validateActiveLetterTemplate,
} from '../helpers/cart-helpers';
import {
  CART_REPOSITORY_PORT,
  CartRepositoryPort,
} from '../ports/cart-repository.port';
import {
  CUSTOM_GIFT_REPOSITORY_PORT,
  CustomGiftRepositoryPort,
} from '../ports/custom-gift-repository.port';

export interface UpdateCartItemInput {
  userId: string;
  itemId: string;
  quantity?: number;
  letterTemplateId?: string | null;
  customMessage?: string | null;
}

@Injectable()
export class UpdateCartItemUseCase {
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
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: UpdateCartItemInput): Promise<CartOutput> {
    const cart = await this.cartRepository.findByUserId(input.userId);
    if (!cart) {
      throw new EntityNotFoundDomainException('Cart', input.userId);
    }

    if (input.letterTemplateId !== undefined) {
      await validateActiveLetterTemplate(
        input.letterTemplateId,
        this.letterTemplateRepository,
      );
    }

    cart.updateItem({
      itemId: input.itemId,
      quantity: input.quantity,
      letterTemplateId: input.letterTemplateId,
      customMessage: input.customMessage,
      now: this.clock.now(),
    });

    await this.cartRepository.save(cart);

    return buildCartOutput({
      cart,
      readyGiftRepository: this.readyGiftRepository,
      customGiftRepository: this.customGiftRepository,
      productRepository: this.productRepository,
    });
  }
}
