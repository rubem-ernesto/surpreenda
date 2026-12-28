import { ValidationDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { TransactionManagerPort } from '../../src/shared/application/ports/transaction-manager.port';
import { CartRepositoryPort } from '../../src/modules/cart/application/ports/cart-repository.port';
import { CustomGiftRepositoryPort } from '../../src/modules/cart/application/ports/custom-gift-repository.port';
import { CreateCustomGiftAndAddToCartUseCase } from '../../src/modules/cart/application/use-cases/create-custom-gift-and-add-to-cart.use-case';
import { Cart } from '../../src/modules/cart/domain/entities/cart.entity';
import { CustomGift } from '../../src/modules/cart/domain/entities/custom-gift.entity';
import { LetterTemplateRepositoryPort } from '../../src/modules/catalog/application/ports/letter-template-repository.port';
import { ProductRepositoryPort } from '../../src/modules/catalog/application/ports/product-repository.port';
import { ReadyGiftRepositoryPort } from '../../src/modules/catalog/application/ports/ready-gift-repository.port';
import {
  Product,
  ProductStatus,
} from '../../src/modules/catalog/domain/entities/product.entity';

describe('CustomGift & Cart', () => {
  const now = new Date('2026-12-04T08:00:00.000Z');

  function makeProduct(id: string, priceAmount: number, status = ProductStatus.AVAILABLE) {
    return Product.createNew({
      images: [{ id: 'image-1', url: 'https://example.com/product.jpg' }],
      storeId: '00000000-0000-4000-8000-000000000001',
      id,
      categoryId: 'cat-1',
      name: `Product ${id}`,
      description: 'Valid description',
      priceAmount,
      priceCurrency: 'AOA',
      status,
      now,
    });
  }

  function makeSut(products: Product[]) {
    let cart: Cart | null = null;
    const customGifts = new Map<string, CustomGift>();
    let counter = 0;

    const cartRepository: CartRepositoryPort = {
      findByUserId: jest.fn(async () => cart),
      save: jest.fn(async (saved) => {
        cart = saved;
      }),
    };

    const customGiftRepository: CustomGiftRepositoryPort = {
      save: jest.fn(async (gift) => {
        customGifts.set(gift.id, gift);
      }),
      findById: jest.fn(async (id) => customGifts.get(id) ?? null),
      findByIds: jest.fn(async (ids) =>
        ids.map((id) => customGifts.get(id)).filter((g): g is CustomGift => Boolean(g)),
      ),
      deleteByIds: jest.fn(),
    };

    const readyGiftRepository: ReadyGiftRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(async () => null),
      findBySlug: jest.fn(),
      findMany: jest.fn(),
    };

    const productRepository: ProductRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(),
      findByIds: jest.fn(async (ids) => products.filter((p) => ids.includes(p.id))),
      findMany: jest.fn(),
    };

    const letterTemplateRepository: LetterTemplateRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(async () => null),
      findMany: jest.fn(),
    };

    const transactionManager: TransactionManagerPort = {
      run: jest.fn(async (work) => work()),
    };

    const idGenerator: IdGeneratorPort = {
      generate: jest.fn(() => `uuid-${++counter}`),
    };

    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    const useCase = new CreateCustomGiftAndAddToCartUseCase(
      cartRepository,
      customGiftRepository,
      readyGiftRepository,
      productRepository,
      letterTemplateRepository,
      transactionManager,
      idGenerator,
      clock,
    );

    return { useCase };
  }

  it('rejects empty CustomGift or duplicate products in domain', () => {
    expect(() =>
      CustomGift.createNew({
        id: 'cg-1',
        userId: 'user-1',
        items: [],
        now,
      }),
    ).toThrow(ValidationDomainException);

    expect(() =>
      CustomGift.createNew({
        id: 'cg-1',
        userId: 'user-1',
        items: [
          { productId: 'prod-1', quantity: 1 },
          { productId: 'prod-1', quantity: 2 },
        ],
        now,
      }),
    ).toThrow(ValidationDomainException);
  });

  it('creates a CustomGift, adds to cart, and computes prices strictly on the server', async () => {
    const { useCase } = makeSut([
      makeProduct('prod-1', 150000), // 1500.00 AOA
      makeProduct('prod-2', 200000), // 2000.00 AOA
    ]);

    const result = await useCase.execute({
      userId: 'user-1',
      name: 'Meu Presente',
      quantity: 2,
      customMessage: 'Com carinho!',
      items: [
        { productId: 'prod-1', quantity: 2 }, // 300000
        { productId: 'prod-2', quantity: 1 }, // 200000 => unit 500000
      ],
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].unitPriceAmount).toBe(500000);
    expect(result.items[0].lineTotalAmount).toBe(1000000);
    expect(result.totalAmount).toBe(1000000);
    expect(result.items[0].customGift?.items).toHaveLength(2);
  });

  it('rejects adding unavailable products to CustomGift', async () => {
    const { useCase } = makeSut([
      makeProduct('prod-1', 150000, ProductStatus.UNAVAILABLE),
    ]);

    await expect(
      useCase.execute({
        userId: 'user-1',
        items: [{ productId: 'prod-1', quantity: 1 }],
      }),
    ).rejects.toThrow(ValidationDomainException);
  });
});
