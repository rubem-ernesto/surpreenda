import {
  ConflictDomainException,
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { TransactionManagerPort } from '../../src/shared/application/ports/transaction-manager.port';
import { CartRepositoryPort } from '../../src/modules/cart/application/ports/cart-repository.port';
import { CustomGiftRepositoryPort } from '../../src/modules/cart/application/ports/custom-gift-repository.port';
import { Cart } from '../../src/modules/cart/domain/entities/cart.entity';
import { LetterTemplateRepositoryPort } from '../../src/modules/catalog/application/ports/letter-template-repository.port';
import { ProductRepositoryPort } from '../../src/modules/catalog/application/ports/product-repository.port';
import { ReadyGiftRepositoryPort } from '../../src/modules/catalog/application/ports/ready-gift-repository.port';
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
  OrderSettingsState,
} from '../../src/modules/orders/application/ports/order-settings-repository.port';
import { CancelMyOrderUseCase } from '../../src/modules/orders/application/use-cases/cancel-my-order.use-case';
import { CreateOrderFromCartUseCase } from '../../src/modules/orders/application/use-cases/create-order-from-cart.use-case';
import { GetOrderAvailabilityUseCase } from '../../src/modules/orders/application/use-cases/get-order-availability.use-case';
import { GetOrderDayLimitUseCase } from '../../src/modules/orders/application/use-cases/get-order-day-limit.use-case';
import { UpdateOrderDayLimitUseCase } from '../../src/modules/orders/application/use-cases/update-order-day-limit.use-case';
import { UpdateOrderStatusUseCase } from '../../src/modules/orders/application/use-cases/update-order-status.use-case';
import {
  Order,
  OrderStatus,
} from '../../src/modules/orders/domain/entities/order.entity';

describe('Order Scheduling & Order-Day-Limit Rule', () => {
  const now = new Date('2026-12-04T10:00:00.000Z');

  function makeSut() {
    let idSeq = 0;
    const orders = new Map<string, Order>();
    let settings: OrderSettingsState = {
      dailyOrderLimit: DEFAULT_ORDER_DAY_LIMIT,
      updatedByAdminId: null,
      updatedAt: null,
    };

    const product = Product.createNew({
      images: [{ id: 'image-1', url: 'https://example.com/product.jpg' }],
      storeId: '00000000-0000-4000-8000-000000000001',
      id: 'prod-1',
      categoryId: 'cat-1',
      name: 'Flor Eterna',
      description: 'Rosa preservada em caixa',
      priceAmount: 100000,
      status: ProductStatus.AVAILABLE,
      now,
    });

    const readyGift = ReadyGift.createNew({
      id: 'rg-1',
      name: 'Caixa Amor',
      description: 'Presente pronto romântico',
      priceAmount: 250000,
      coverImageUrl: 'https://example.com/cover.jpg',
      status: ReadyGiftStatus.PUBLISHED,
      items: [{ productId: 'prod-1', quantity: 1 }],
      now,
    });

    const recipient = Recipient.createNew({
      id: 'rec-1',
      userId: 'user-1',
      fullName: 'Joana Mateus',
      phone: '+244923111222',
      addressLine: 'Av. 4 de Fevereiro, 10',
      municipality: 'Luanda',
      province: 'Luanda',
      now,
    });

    const cart = Cart.createEmpty({ id: 'cart-1', userId: 'user-1', now });

    const refillCart = () => {
      if (cart.items.length === 0) {
        cart.addReadyGiftItem({
          itemId: `ci-${++idSeq}`,
          readyGiftId: 'rg-1',
          quantity: 1,
          now,
        });
      }
    };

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
      countActiveOrdersByDateRange: jest.fn(async (from, to) => {
        const fromIso = from.toISOString().slice(0, 10);
        const toIso = to.toISOString().slice(0, 10);
        const counts = new Map<string, number>();
        for (const o of orders.values()) {
          if (
            o.status !== OrderStatus.CANCELLED &&
            o.scheduledDeliveryDateIso >= fromIso &&
            o.scheduledDeliveryDateIso <= toIso
          ) {
            counts.set(
              o.scheduledDeliveryDateIso,
              (counts.get(o.scheduledDeliveryDateIso) ?? 0) + 1,
            );
          }
        }
        return counts;
      }),
    };

    const orderSettingsRepository: OrderSettingsRepositoryPort = {
      getSettings: jest.fn(async () => ({ ...settings })),
      updateDailyOrderLimit: jest.fn(async ({ dailyOrderLimit, adminId, now: ts }) => {
        settings = {
          dailyOrderLimit,
          updatedByAdminId: adminId,
          updatedAt: ts,
        };
        return { ...settings };
      }),
    };

    const cartRepository: CartRepositoryPort = {
      findByUserId: jest.fn(async () => cart),
      save: jest.fn(),
    };

    const customGiftRepository: CustomGiftRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(),
      findByIds: jest.fn(async () => []),
      deleteByIds: jest.fn(),
    };

    const recipientRepository: RecipientRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(async (id) => (id === 'rec-1' ? recipient : null)),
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
      findById: jest.fn(),
      findMany: jest.fn(),
    };

    const transactionManager: TransactionManagerPort = {
      run: jest.fn(async (work) => work()),
    };

    const idGenerator: IdGeneratorPort = {
      generate: jest.fn(() => `uuid-${++idSeq}`),
    };

    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    return {
      refillCart,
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
      cancelMyOrderUseCase: new CancelMyOrderUseCase(orderRepository, clock),
      getAvailabilityUseCase: new GetOrderAvailabilityUseCase(
        orderRepository,
        orderSettingsRepository,
        clock,
      ),
      getDayLimitUseCase: new GetOrderDayLimitUseCase(orderSettingsRepository),
      updateDayLimitUseCase: new UpdateOrderDayLimitUseCase(
        orderSettingsRepository,
        clock,
      ),
      updateOrderStatusUseCase: new UpdateOrderStatusUseCase(
        orderRepository,
        orderSettingsRepository,
        transactionManager,
        clock,
      ),
    };
  }

  it('defaults daily order limit to 5 and blocks the 6th order on the same day', async () => {
    const { refillCart, createOrderUseCase, getDayLimitUseCase } = makeSut();

    const currentSettings = await getDayLimitUseCase.execute();
    expect(currentSettings.dailyOrderLimit).toBe(5);

    for (let i = 0; i < 5; i += 1) {
      refillCart();
      const placed = await createOrderUseCase.execute({
        userId: 'user-1',
        recipientId: 'rec-1',
        scheduledDeliveryDate: '2026-12-10',
      });
      expect(placed.scheduledDeliveryDate).toBe('2026-12-10');
    }

    // 6th order on 2026-12-10 must be rejected
    refillCart();
    await expect(
      createOrderUseCase.execute({
        userId: 'user-1',
        recipientId: 'rec-1',
        scheduledDeliveryDate: '2026-12-10',
      }),
    ).rejects.toThrow(ConflictDomainException);

    // Another day (2026-12-11) still has 5 slots
    const otherDayOrder = await createOrderUseCase.execute({
      userId: 'user-1',
      recipientId: 'rec-1',
      scheduledDeliveryDate: '2026-12-11',
    });
    expect(otherDayOrder.scheduledDeliveryDate).toBe('2026-12-11');
  });

  it('frees the day slot when an order is cancelled and enforces limit on reactivation', async () => {
    const {
      refillCart,
      createOrderUseCase,
      cancelMyOrderUseCase,
      updateDayLimitUseCase,
      updateOrderStatusUseCase,
    } = makeSut();

    await updateDayLimitUseCase.execute({
      dailyOrderLimit: 2,
      adminId: 'admin-1',
    });

    refillCart();
    const order1 = await createOrderUseCase.execute({
      userId: 'user-1',
      recipientId: 'rec-1',
      scheduledDeliveryDate: '2026-12-12',
    });

    refillCart();
    await createOrderUseCase.execute({
      userId: 'user-1',
      recipientId: 'rec-1',
      scheduledDeliveryDate: '2026-12-12',
    });

    // Day is now full (2/2)
    refillCart();
    await expect(
      createOrderUseCase.execute({
        userId: 'user-1',
        recipientId: 'rec-1',
        scheduledDeliveryDate: '2026-12-12',
      }),
    ).rejects.toThrow(ConflictDomainException);

    // Non-owner cannot cancel
    await expect(
      cancelMyOrderUseCase.execute('other-user', order1.id),
    ).rejects.toThrow(ForbiddenDomainException);

    // Owner cancels order1 -> slot becomes free
    const cancelled = await cancelMyOrderUseCase.execute('user-1', order1.id);
    expect(cancelled.status).toBe(OrderStatus.CANCELLED);

    // 3rd booking succeeds now that slot was freed
    const order3 = await createOrderUseCase.execute({
      userId: 'user-1',
      recipientId: 'rec-1',
      scheduledDeliveryDate: '2026-12-12',
    });
    expect(order3.scheduledDeliveryDate).toBe('2026-12-12');

    // Reactivating order1 while day is full (2/2) must fail
    await expect(
      updateOrderStatusUseCase.execute({
        orderId: order1.id,
        status: OrderStatus.PENDING,
      }),
    ).rejects.toThrow(ConflictDomainException);
  });

  it('allows admin to increase daily limit, rejects past dates, and computes availability', async () => {
    const {
      refillCart,
      createOrderUseCase,
      updateDayLimitUseCase,
      getAvailabilityUseCase,
    } = makeSut();

    await expect(
      updateDayLimitUseCase.execute({ dailyOrderLimit: 0, adminId: 'admin-1' }),
    ).rejects.toThrow(ValidationDomainException);

    refillCart();
    await expect(
      createOrderUseCase.execute({
        userId: 'user-1',
        recipientId: 'rec-1',
        scheduledDeliveryDate: '2026-12-03',
      }),
    ).rejects.toThrow(ValidationDomainException);

    await updateDayLimitUseCase.execute({ dailyOrderLimit: 3, adminId: 'admin-1' });

    await createOrderUseCase.execute({
      userId: 'user-1',
      recipientId: 'rec-1',
      scheduledDeliveryDate: '2026-12-15',
    });

    const availability = await getAvailabilityUseCase.execute({
      from: '2026-12-15',
      to: '2026-12-16',
    });

    expect(availability).toEqual({
      dailyOrderLimit: 3,
      days: [
        {
          date: '2026-12-15',
          bookedCount: 1,
          remainingSlots: 2,
          isAvailable: true,
        },
        {
          date: '2026-12-16',
          bookedCount: 0,
          remainingSlots: 3,
          isAvailable: true,
        },
      ],
    });
  });
});
