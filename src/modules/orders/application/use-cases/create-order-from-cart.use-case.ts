import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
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
  CART_REPOSITORY_PORT,
  CartRepositoryPort,
} from '../../../cart/application/ports/cart-repository.port';
import {
  CUSTOM_GIFT_REPOSITORY_PORT,
  CustomGiftRepositoryPort,
} from '../../../cart/application/ports/custom-gift-repository.port';
import { CartItemType } from '../../../cart/domain/entities/cart.entity';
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
  RECIPIENT_REPOSITORY_PORT,
  RecipientRepositoryPort,
} from '../../../customers/application/ports/recipient-repository.port';
import { Order } from '../../domain/entities/order.entity';
import { ScheduledDeliveryDate } from '../../domain/value-objects/scheduled-delivery-date.vo';
import { assertOrderDaySlotAvailable } from '../helpers/order-day-limit.helper';
import { OrderOutput, toOrderOutput } from '../mappers/order-output.mapper';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';
import {
  ORDER_SETTINGS_REPOSITORY_PORT,
  OrderSettingsRepositoryPort,
} from '../ports/order-settings-repository.port';

export interface CreateOrderFromCartInput {
  userId: string;
  recipientId: string;
  scheduledDeliveryDate?: string;
  paymentMethodDescription?: string;
}

@Injectable()
export class CreateOrderFromCartUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
    @Inject(ORDER_SETTINGS_REPOSITORY_PORT)
    private readonly orderSettingsRepository: OrderSettingsRepositoryPort,
    @Inject(CART_REPOSITORY_PORT)
    private readonly cartRepository: CartRepositoryPort,
    @Inject(CUSTOM_GIFT_REPOSITORY_PORT)
    private readonly customGiftRepository: CustomGiftRepositoryPort,
    @Inject(RECIPIENT_REPOSITORY_PORT)
    private readonly recipientRepository: RecipientRepositoryPort,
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

  public async execute(input: CreateOrderFromCartInput): Promise<OrderOutput> {
    const now = this.clock.now();
    const scheduledDate = ScheduledDeliveryDate.create(
      input.scheduledDeliveryDate ?? now.toISOString().slice(0, 10),
    );
    if (scheduledDate.isBeforeDate(now)) {
      throw new ValidationDomainException(
        `Cannot schedule delivery for a past date (${scheduledDate.toIsoDate()}).`,
        'PAST_SCHEDULED_DELIVERY_DATE',
      );
    }

    const order = await this.transactionManager.run(async () => {

      const cart = await this.cartRepository.findByUserId(input.userId);
      if (!cart || cart.items.length === 0) {
        throw new ValidationDomainException(
          'Cannot place an order with an empty cart.',
          'EMPTY_CART',
        );
      }

      // The daily capacity rule applies only to the legacy gift service.
      if (cart.items.some((item) => item.itemType !== CartItemType.PRODUCT)) {
        await assertOrderDaySlotAvailable({
          scheduledDate, orderRepository: this.orderRepository,
          orderSettingsRepository: this.orderSettingsRepository,
        });
      }

      const recipient = await this.recipientRepository.findById(input.recipientId);
      if (!recipient) {
        throw new EntityNotFoundDomainException('Recipient', input.recipientId);
      }
      if (recipient.userId !== input.userId) {
        throw new ForbiddenDomainException(
          'You are not allowed to use this recipient.',
        );
      }

      const customGiftIds = cart.items
        .filter((item) => item.itemType === CartItemType.CUSTOM_GIFT && item.customGiftId)
        .map((item) => item.customGiftId as string);
      const customGifts = await this.customGiftRepository.findByIds(customGiftIds);
      const customGiftMap = new Map(customGifts.map((gift) => [gift.id, gift]));

      const readyGiftIds = cart.items
        .filter((item) => item.itemType === CartItemType.READY_GIFT && item.readyGiftId)
        .map((item) => item.readyGiftId as string);
      const readyGifts = await Promise.all(
        readyGiftIds.map((id) => this.readyGiftRepository.findById(id)),
      );
      const readyGiftMap = new Map(
        readyGifts
          .filter((g): g is NonNullable<typeof g> => g !== null)
          .map((g) => [g.id, g]),
      );

      const allProductIds = Array.from(
        new Set([
          ...readyGifts
            .filter((g): g is NonNullable<typeof g> => g !== null)
            .flatMap((g) => g.items.map((entry) => entry.productId)),
          ...customGifts.flatMap((g) => g.items.map((entry) => entry.productId)),
          ...cart.items.flatMap((item) => item.productId ? [item.productId] : []),
        ]),
      );
      const products = await this.productRepository.findByIds(allProductIds);
      const productMap = new Map(products.map((p) => [p.id, p]));

      const orderItems = [];

      for (const cartItem of cart.items) {
        let letterTitleSnapshot: string | null = null;
        let letterBodySnapshot: string | null = null;
        if (cartItem.letterTemplateId) {
          const template = await this.letterTemplateRepository.findById(
            cartItem.letterTemplateId,
          );
          if (!template || !template.isActive) {
            throw new ValidationDomainException(
              `Letter template (${cartItem.letterTemplateId}) is unavailable.`,
              'UNAVAILABLE_LETTER_TEMPLATE',
            );
          }
          letterTitleSnapshot = template.title;
          letterBodySnapshot = template.body;
        }

        if (cartItem.itemType === CartItemType.PRODUCT && cartItem.productId) {
          const product = productMap.get(cartItem.productId);
          if (!product || !product.isAvailable() || !product.isIndividuallySellable) {
            throw new ValidationDomainException('Product is no longer available for sale.', 'UNAVAILABLE_PRODUCT_IN_ORDER');
          }
          orderItems.push({
            id: this.idGenerator.generate(), itemType: 'PRODUCT' as const,
            sourceReadyGiftId: null, sourceCustomGiftId: null,
            titleSnapshot: product.name, unitPriceAmount: product.price.amount,
            currency: product.price.currency, quantity: cartItem.quantity.value,
            letterTemplateId: null, letterTitleSnapshot: null, letterBodySnapshot: null,
            customMessage: null,
            components: [{ id: this.idGenerator.generate(), sourceProductId: product.id,
              productNameSnapshot: product.name, unitPriceAmount: product.price.amount,
              currency: product.price.currency, quantity: 1 }],
          });
          continue;
        }
        if (cartItem.itemType === CartItemType.READY_GIFT && cartItem.readyGiftId) {
          const readyGift = readyGiftMap.get(cartItem.readyGiftId);
          if (!readyGift || readyGift.status !== ReadyGiftStatus.PUBLISHED) {
            throw new ValidationDomainException(
              `ReadyGift (${cartItem.readyGiftId}) is no longer available.`,
              'UNAVAILABLE_READY_GIFT',
            );
          }

          const components = readyGift.items.map((giftItem) => {
            const product = productMap.get(giftItem.productId);
            if (!product || !product.isAvailable()) {
              throw new ValidationDomainException(
                `Product (${giftItem.productId}) inside ReadyGift (${readyGift.name}) is unavailable.`,
                'UNAVAILABLE_PRODUCT_IN_ORDER',
              );
            }
            return {
              id: this.idGenerator.generate(),
              sourceProductId: product.id,
              productNameSnapshot: product.name,
              unitPriceAmount: product.price.amount,
              currency: product.price.currency,
              quantity: giftItem.quantity.value,
            };
          });

          orderItems.push({
            id: this.idGenerator.generate(),
            itemType: 'READY_GIFT' as const,
            sourceReadyGiftId: readyGift.id,
            sourceCustomGiftId: null,
            titleSnapshot: readyGift.name,
            unitPriceAmount: readyGift.price.amount,
            currency: readyGift.price.currency,
            quantity: cartItem.quantity.value,
            letterTemplateId: cartItem.letterTemplateId,
            letterTitleSnapshot,
            letterBodySnapshot,
            customMessage: cartItem.customMessage,
            components,
          });
          continue;
        }

        if (cartItem.itemType === CartItemType.CUSTOM_GIFT && cartItem.customGiftId) {
          const customGift = customGiftMap.get(cartItem.customGiftId);
          if (!customGift || customGift.userId !== input.userId) {
            throw new ValidationDomainException(
              `CustomGift (${cartItem.customGiftId}) is unavailable.`,
              'UNAVAILABLE_CUSTOM_GIFT',
            );
          }

          let unitPriceAmount = 0;
          let currency = 'AOA';
          const components = customGift.items.map((giftItem) => {
            const product = productMap.get(giftItem.productId);
            if (!product || !product.isAvailable()) {
              throw new ValidationDomainException(
                `Product (${giftItem.productId}) in CustomGift is unavailable.`,
                'UNAVAILABLE_PRODUCT_IN_ORDER',
              );
            }
            currency = product.price.currency;
            unitPriceAmount += product.price.amount * giftItem.quantity.value;
            return {
              id: this.idGenerator.generate(),
              sourceProductId: product.id,
              productNameSnapshot: product.name,
              unitPriceAmount: product.price.amount,
              currency: product.price.currency,
              quantity: giftItem.quantity.value,
            };
          });

          orderItems.push({
            id: this.idGenerator.generate(),
            itemType: 'CUSTOM_GIFT' as const,
            sourceReadyGiftId: null,
            sourceCustomGiftId: customGift.id,
            titleSnapshot: customGift.name ?? 'Custom Gift',
            unitPriceAmount,
            currency,
            quantity: cartItem.quantity.value,
            letterTemplateId: cartItem.letterTemplateId,
            letterTitleSnapshot,
            letterBodySnapshot,
            customMessage: cartItem.customMessage,
            components,
          });
        }
      }

      const orderId = this.idGenerator.generate();
      const createdOrder = Order.createNew({
        id: orderId,
        orderNumber: this.buildOrderNumber(orderId, now),
        userId: input.userId,
        scheduledDeliveryDate: scheduledDate.toDate(),
        recipientSnapshot: {
          sourceRecipientId: recipient.id,
          fullName: recipient.fullName,
          phone: recipient.phone,
          addressLine: recipient.addressLine,
          municipality: recipient.municipality,
          province: recipient.province,
          deliveryNotes: recipient.deliveryNotes,
        },
        paymentRecordId: this.idGenerator.generate(),
        paymentMethodDescription: input.paymentMethodDescription,
        items: orderItems,
        now,
      });

      await this.orderRepository.save(createdOrder);

      // Clear cart lines without deleting CustomGift records referenced by the order.
      cart.clear(now);
      await this.cartRepository.save(cart);

      return createdOrder;
    });

    return toOrderOutput(order);
  }

  private buildOrderNumber(orderId: string, now: Date): string {
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = orderId.replace(/-/g, '').slice(0, 6).toUpperCase();
    return `SUR-${datePart}-${suffix}`;
  }
}
