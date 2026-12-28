import {
  EntityNotFoundDomainException,
  ValidationDomainException,
} from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { TransactionManagerPort } from '../../src/shared/application/ports/transaction-manager.port';
import { ProductRepositoryPort } from '../../src/modules/catalog/application/ports/product-repository.port';
import { ReadyGiftRepositoryPort } from '../../src/modules/catalog/application/ports/ready-gift-repository.port';
import { CreateReadyGiftUseCase } from '../../src/modules/catalog/application/use-cases/create-ready-gift.use-case';
import {
  Product,
  ProductStatus,
} from '../../src/modules/catalog/domain/entities/product.entity';
import {
  ReadyGift,
  ReadyGiftStatus,
} from '../../src/modules/catalog/domain/entities/ready-gift.entity';

describe('CreateReadyGiftUseCase', () => {
  const now = new Date('2026-12-04T00:00:00.000Z');

  function makeProduct(id: string, status: ProductStatus): Product {
    return Product.createNew({
      images: [{ id: 'image-1', url: 'https://example.com/product.jpg' }],
      storeId: '00000000-0000-4000-8000-000000000001',
      id,
      categoryId: 'cat-1',
      name: `Product ${id}`,
      description: 'Valid product description',
      priceAmount: 10000,
      status,
      now,
    });
  }

  function makeSut(products: Product[]) {
    const gifts = new Map<string, ReadyGift>();

    const readyGiftRepository: ReadyGiftRepositoryPort = {
      save: jest.fn(async (gift) => {
        gifts.set(gift.id, gift);
      }),
      findById: jest.fn(async (id) => gifts.get(id) ?? null),
      findBySlug: jest.fn(async (slug) => {
        return [...gifts.values()].find((g) => g.slug.value === slug) ?? null;
      }),
      findMany: jest.fn(),
    };

    const productRepository: ProductRepositoryPort = {
      save: jest.fn(),
      findById: jest.fn(),
      findByIds: jest.fn(async (ids) =>
        products.filter((product) => ids.includes(product.id)),
      ),
      findMany: jest.fn(),
    };

    const transactionManager: TransactionManagerPort = {
      run: jest.fn(async (work) => work()),
    };

    const idGenerator: IdGeneratorPort = {
      generate: jest.fn(() => 'gift-uuid-1'),
    };

    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    const useCase = new CreateReadyGiftUseCase(
      readyGiftRepository,
      productRepository,
      transactionManager,
      idGenerator,
      clock,
    );

    return { useCase, readyGiftRepository, transactionManager };
  }

  it('creates a published ReadyGift when all referenced products are available', async () => {
    const { useCase, readyGiftRepository, transactionManager } = makeSut([
      makeProduct('prod-1', ProductStatus.AVAILABLE),
      makeProduct('prod-2', ProductStatus.AVAILABLE),
    ]);

    const result = await useCase.execute({
      name: 'Surpresa Romântica',
      description: 'Caixa com chocolate e flores.',
      priceAmount: 500000,
      coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/romantica.jpg',
      status: ReadyGiftStatus.PUBLISHED,
      items: [
        { productId: 'prod-1', quantity: 1 },
        { productId: 'prod-2', quantity: 2 },
      ],
    });

    expect(result.id).toBe('gift-uuid-1');
    expect(result.status).toBe(ReadyGiftStatus.PUBLISHED);
    expect(transactionManager.run).toHaveBeenCalledTimes(1);
    expect(readyGiftRepository.save).toHaveBeenCalledTimes(1);
  });

  it('fails if a referenced product does not exist', async () => {
    const { useCase } = makeSut([]);

    await expect(
      useCase.execute({
        name: 'Missing Product Gift',
        description: 'Contains unknown product.',
        priceAmount: 500000,
        coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/gift.jpg',
        items: [{ productId: 'missing-id', quantity: 1 }],
      }),
    ).rejects.toThrow(EntityNotFoundDomainException);
  });

  it('rejects publishing a ReadyGift containing an unavailable product', async () => {
    const { useCase } = makeSut([
      makeProduct('prod-1', ProductStatus.UNAVAILABLE),
    ]);

    await expect(
      useCase.execute({
        name: 'Unavailable Product Gift',
        description: 'Contains unavailable product.',
        priceAmount: 500000,
        coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/gift.jpg',
        status: ReadyGiftStatus.PUBLISHED,
        items: [{ productId: 'prod-1', quantity: 1 }],
      }),
    ).rejects.toThrow(ValidationDomainException);
  });
});
