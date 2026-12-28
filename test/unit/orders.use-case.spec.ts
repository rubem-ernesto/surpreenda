import {
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { TransactionManagerPort } from '../../src/shared/application/ports/transaction-manager.port';
import { CartRepositoryPort } from '../../src/modules/cart/application/ports/cart-repository.port';
import { CustomGiftRepositoryPort } from '../../src/modules/cart/application/ports/custom-gift-repository.port';
import { Cart } from '../../src/modules/cart/domain/entities/cart.entity';
import { CustomGift } from '../../src/modules/cart/domain/entities/custom-gift.entity';
import { LetterTemplateRepositoryPort } from '../../src/modules/catalog/application/ports/letter-template-repository.port';
import { ProductRepositoryPort } from '../../src/modules/catalog/application/ports/product-repository.port';
import { ReadyGiftRepositoryPort } from '../../src/modules/catalog/application/ports/ready-gift-repository.port';
import { LetterTemplate } from '../../src/modules/catalog/domain/entities/letter-template.entity';
import {
  Product,
  ProductStatus,
} from '../../src/modules/catalog/domain/entities/product.entity';
import {
  ReadyGift,
  ReadyGiftStatus,
} from '../../src/modules/catalog/domain/entities/ready-gift.entity';
import { RecipientRepositoryPort } from '../../src/modules/customers/application/ports/recipient-repository.port';
import { Recipient } from '../../src/modules/customers/domain/entities/recipient.entity';
import { OrderRepositoryPort } from '../../src/modules/orders/application/ports/order-repository.port';
import {
  DEFAULT_ORDER_DAY_LIMIT,
  OrderSettingsRepositoryPort,
} from '../../src/modules/orders/application/ports/order-settings-repository.port';
import { CreateOrderFromCartUseCase } from '../../src/modules/orders/application/use-cases/create-order-from-cart.use-case';
import { UpdateOrderDeliveryStatusUseCase } from '../../src/modules/orders/application/use-cases/update-order-delivery-status.use-case';
import { UpdateOrderStatusUseCase } from '../../src/modules/orders/application/use-cases/update-order-status.use-case';
import {
  DeliveryStatus,
  Order,
  OrderStatus,
  PaymentStatus,
} from '../../src/modules/orders/domain/entities/order.entity';

describe('Orders Use Cases & Delivery Status', () => {
  const now = new Date('2026-12-04T09:00:00.000Z');

  function makeSut() {
    let counter = 0;
    const orders = new Map<string, Order>();

    const product = Product.createNew({
      images: [{ id: 'image-1', url: 'https://example.com/product.jpg' }],
      storeId: '00000000-0000-4000-8000-000000000001',
      id: 'prod-1',
      categoryId: 'cat-1',
      name: 'Chocolate Belga',
      description: 'Caixa de chocolate',
      priceAmount: 150000,
      priceCurrency: 'AOA',
      status: ProductStatus.AVAILABLE,
      now,
    });

    const readyGift = ReadyGift.createNew({
      id: 'rg-1',
      name: 'Surpresa Especial',
      description: 'Caixa de chocolate especial',
      priceAmount: 200000,
      priceCurrency: 'AOA',
      coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/gift.jpg',
      status: ReadyGiftStatus.PUBLISHED,
      items: [{ productId: 'prod-1', quantity: 1 }],
      now,
    });

    const customGift = CustomGift.createNew({
      id: 'cg-1',
      userId: 'user-1',
      name: 'Meu Presente',
      items: [{ productId: 'prod-1', quantity: 2 }],
      now,
    });

    const letterTemplate = LetterTemplate.createNew({
      id: 'lt-1',
      title: 'Carinho',
      occasion: 'Aniversário',
      body: 'Feliz aniversário!',
      now,
    });

    const recipientOwner = Recipient.createNew({
      id: 'rec-1',
      userId: 'user-1',
      fullName: 'Ana Paula',
      phone: '+244923444555',
      addressLine: 'Rua 1, Luanda',
      municipality: 'Luanda',
      province: 'Luanda',
      deliveryNotes: 'Portão azul',
      now,
    });

    const recipientOther = Recipient.createNew({
      id: 'rec-other',
      userId: 'user-2',
      fullName: 'Outro',
      phone: '+244923000000',
      addressLine: 'Rua 2, Luanda',
      municipality: 'Luanda',
      province: 'Luanda',
      now,
    });

    const cart = Cart.createEmpty({ id: 'cart-1', userId: 'user-1', now });
    cart.addReadyGiftItem({
      itemId: 'ci-1',
      readyGiftId: 'rg-1',
      quantity: 1,
      letterTemplateId: 'lt-1',
      customMessage: 'Com amor',
      now,
    });
    cart.addCustomGiftItem({
      itemId: 'ci-2',
      customGiftId: 'cg-1',
      quantity: 1,
      now,
    });

    const orderRepository: OrderRepositoryPort = {
      save: jest.fn(async (order) => {
        orders.set(order.id, order);
      }),
      findById: jest.fn(async (id) => orders.get(id) ?? null),
      findManyByUserId: jest.fn(),
      findManyForAdmin: jest.fn(),
      lockScheduledDate: jest.fn(async () => undefined),
      countActiveOrdersForDate: jest.fn(async (date) => {
        const iso = date.toISOString().slice(0, 10);
        return [...orders.values()].filter(
          (o) => o.scheduledDeliveryDateIso === iso && o.status !== OrderStatus.CANCELLED,
        ).length;
      }),
      countActiveOrdersByDateRange: jest.fn(async () => new Map()),
    };

    const orderSettingsRepository: OrderSettingsRepositoryPort = {
      getSettings: jest.fn(async () => ({
        dailyOrderLimit: DEFAULT_ORDER_DAY_LIMIT,
        updatedByAdminId: null,
        updatedAt: null,
      })),
      updateDailyOrderLimit: jest.fn(),
    };

    const cartRepository: CartRepositoryPort = {
      findByUserId: jest.fn(async (userId) => (userId === 'user-1' ? cart : null)),
      save: jest.fn(),
    };

    const customGiftRepository: CustomGiftRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(),
      findByIds: jest.fn(async () => [customGift]),
      deleteByIds: jest.fn(),
    };

    const recipientRepository: RecipientRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(async (id) => {
        if (id === 'rec-1') return recipientOwner;
        if (id === 'rec-other') return recipientOther;
        return null;
      }),
      findManyByUserId: jest.fn(),
      deleteById: jest.fn(),
    };

    const readyGiftRepository: ReadyGiftRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(async (id) => (id === 'rg-1' ? readyGift : null)),
      findBySlug: jest.fn(),
      findMany: jest.fn(),
    };

    const productRepository: ProductRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(),
      findByIds: jest.fn(async () => [product]),
      findMany: jest.fn(),
    };

    const letterTemplateRepository: LetterTemplateRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(async (id) => (id === 'lt-1' ? letterTemplate : null)),
      findMany: jest.fn(),
    };

    const transactionManager: TransactionManagerPort = {
      run: jest.fn(async (work) => work()),
    };

    const idGenerator: IdGeneratorPort = {
      generate: jest.fn(() => `00000000-0000-0000-0000-00000000000${++counter}`),
    };

    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    return {
      cart, product, orderRepository,
      createOrderUseCase: new CreateOrderFromCartUseCase(
        orderRepository,
        orderSettingsRepository,
        cartRepository,
        customGiftRepository,
        recipientRepository,
        readyGiftRepository,
        productRepository,
        letterTemplateRepository,
        transactionManager,
        idGenerator,
        clock,
      ),
      updateDeliveryUseCase: new UpdateOrderDeliveryStatusUseCase(
        orderRepository,
        clock,
      ),
      updateStatusUseCase: new UpdateOrderStatusUseCase(
        orderRepository,
        orderSettingsRepository,
        transactionManager,
        clock,
      ),
    };
  }

  it('checks out individual products without a gift or daily capacity limit', async () => {
    const { cart, product, orderRepository, createOrderUseCase } = makeSut();
    cart.clear(now);
    cart.addProductItem({ itemId: 'product-line', productId: product.id, quantity: 2, now });
    const count = orderRepository.countActiveOrdersForDate as jest.Mock;
    count.mockResolvedValue(100);
    const order = await createOrderUseCase.execute({ userId: 'user-1', recipientId: 'rec-1' });
    expect(order.totalAmount).toBe(300000);
    expect(order.items[0].itemType).toBe('PRODUCT');
    expect(order.items[0].components[0].sourceProductId).toBe(product.id);
    expect(count).not.toHaveBeenCalled();
    expect(cart.items).toHaveLength(0);
  });

  it('places an order with NOT_DELIVERED status, delivery location snapshot, and clears cart', async () => {
    const { cart, createOrderUseCase, updateDeliveryUseCase, updateStatusUseCase } =
      makeSut();

    const order = await createOrderUseCase.execute({
      userId: 'user-1',
      recipientId: 'rec-1',
      paymentMethodDescription: 'Multicaixa Express',
    });

    expect(order.status).toBe(OrderStatus.PENDING);
    expect(order.deliveryStatus).toBe(DeliveryStatus.NOT_DELIVERED);
    expect(order.deliveredAt).toBeNull();
    expect(order.deliveryLocation.addressLine).toBe('Rua 1, Luanda');
    expect(order.totalAmount).toBe(500000); // 200000 (ReadyGift) + 2 * 150000 (CustomGift)
    expect(order.items[0].letterTitleSnapshot).toBe('Carinho');
    expect(order.items[0].letterBodySnapshot).toBe('Feliz aniversário!');
    expect(order.payment.status).toBe(PaymentStatus.PENDING);
    expect(cart.items).toHaveLength(0);

    const delivered = await updateDeliveryUseCase.execute({
      orderId: order.id,
      deliveryStatus: DeliveryStatus.DELIVERED,
    });
    expect(delivered.deliveryStatus).toBe(DeliveryStatus.DELIVERED);
    expect(delivered.deliveredAt).toEqual(now);

    await expect(
      updateStatusUseCase.execute({
        orderId: order.id,
        status: OrderStatus.CANCELLED,
      }),
    ).rejects.toThrow(ValidationDomainException);
  });

  it('prevents placing an order using another user recipient', async () => {
    const { createOrderUseCase } = makeSut();

    await expect(
      createOrderUseCase.execute({
        userId: 'user-1',
        recipientId: 'rec-other',
      }),
    ).rejects.toThrow(ForbiddenDomainException);
  });
});
