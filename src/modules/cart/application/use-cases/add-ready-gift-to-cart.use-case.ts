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
import { ReadyGiftStatus } from '../../../catalog/domain/entities/ready-gift.entity';
import {
  buildCartOutput,
  CartOutput,
  getOrCreateCart,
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

export interface AddReadyGiftToCartInput {
  userId: string;
  readyGiftId: string;
  quantity: number;
  letterTemplateId?: string | null;
  customMessage?: string | null;
}

@Injectable()
export class AddReadyGiftToCartUseCase {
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
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: AddReadyGiftToCartInput): Promise<CartOutput> {
    const readyGift = await this.readyGiftRepository.findById(input.readyGiftId);
    if (!readyGift) {
      throw new EntityNotFoundDomainException('ReadyGift', input.readyGiftId);
    }
    if (readyGift.status !== ReadyGiftStatus.PUBLISHED) {
      throw new ValidationDomainException(
        'Only published ReadyGifts can be added to the cart.',
        'READY_GIFT_NOT_PUBLISHED',
      );
    }

    await validateActiveLetterTemplate(
      input.letterTemplateId,
      this.letterTemplateRepository,
    );

    const cart = await getOrCreateCart({
      userId: input.userId,
      cartRepository: this.cartRepository,
      idGenerator: this.idGenerator,
      clock: this.clock,
    });

    cart.addReadyGiftItem({
      itemId: this.idGenerator.generate(),
      readyGiftId: readyGift.id,
      quantity: input.quantity,
      letterTemplateId: input.letterTemplateId ?? null,
      customMessage: input.customMessage ?? null,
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
