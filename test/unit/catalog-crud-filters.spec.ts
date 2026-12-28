import {
  EntityNotFoundDomainException,
  ValidationDomainException,
} from '../../src/shared/domain/exceptions/domain.exception';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { TransactionManagerPort } from '../../src/shared/application/ports/transaction-manager.port';
import { CategoryRepositoryPort } from '../../src/modules/catalog/application/ports/category-repository.port';
import { ProductRepositoryPort } from '../../src/modules/catalog/application/ports/product-repository.port';
import { ReadyGiftRepositoryPort } from '../../src/modules/catalog/application/ports/ready-gift-repository.port';
import { ArchiveProductUseCase } from '../../src/modules/catalog/application/use-cases/archive-product.use-case';
import { GetCategoryUseCase } from '../../src/modules/catalog/application/use-cases/get-category.use-case';
import { GetReadyGiftUseCase } from '../../src/modules/catalog/application/use-cases/get-ready-gift.use-case';
import { ListProductsUseCase } from '../../src/modules/catalog/application/use-cases/list-products.use-case';
import { UpdateCategoryUseCase } from '../../src/modules/catalog/application/use-cases/update-category.use-case';
import { UpdateReadyGiftUseCase } from '../../src/modules/catalog/application/use-cases/update-ready-gift.use-case';
import { Category } from '../../src/modules/catalog/domain/entities/category.entity';
import {
  Product,
  ProductStatus,
} from '../../src/modules/catalog/domain/entities/product.entity';
import {
  ReadyGift,
  ReadyGiftStatus,
} from '../../src/modules/catalog/domain/entities/ready-gift.entity';

describe('Catalog CRUD & Filters', () => {
  const now = new Date('2026-12-04T12:00:00.000Z');

  it('updates and filters categories, products, and ready gifts cleanly', async () => {
    const category = Category.createNew({
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Chocolates',
      description: 'Doces finos',
      now,
    });

    const product = Product.createNew({
      images: [{ id: 'image-1', url: 'https://example.com/product.jpg' }],
      storeId: '00000000-0000-4000-8000-000000000001',
      id: '22222222-2222-4222-8222-222222222222',
      categoryId: category.id,
      name: 'Trufa Belga',
      description: 'Caixa de trufas belgas',
      priceAmount: 150000,
      status: ProductStatus.AVAILABLE,
      now,
    });

    const readyGift = ReadyGift.createNew({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Kit Doce',
      description: 'Presente com trufas',
      priceAmount: 300000,
      coverImageUrl: 'https://example.com/kit.jpg',
      status: ReadyGiftStatus.DRAFT,
      items: [{ productId: product.id, quantity: 1 }],
      now,
    });

    const categoryRepo: CategoryRepositoryPort = {
      save: jest.fn(async () => undefined),
      findById: jest.fn(async (id) => (id === category.id ? category : null)),
      findBySlug: jest.fn(async (slug) => (slug === category.slug.value ? category : null)),
      findMany: jest.fn(),
    };

    const productRepo: ProductRepositoryPort = {
      save: jest.fn(async () => undefined),
      findById: jest.fn(async (id) => (id === product.id ? product : null)),
      findByIds: jest.fn(async () => [product]),
      findMany: jest.fn(async (pagination, filters) => ({
        items: [product],
        total: 1,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: 1,
      })),
    };

    const readyGiftRepo: ReadyGiftRepositoryPort = {
      save: jest.fn(async () => undefined),
      findById: jest.fn(async (id) => (id === readyGift.id ? readyGift : null)),
      findBySlug: jest.fn(async (slug) =>
        slug === readyGift.slug.value ? readyGift : null,
      ),
      findMany: jest.fn(),
    };

    const txManager: TransactionManagerPort = {
      run: jest.fn(async (work) => work()),
    };
    const clock: ClockPort = { now: jest.fn(() => now) };

    const updateCategory = new UpdateCategoryUseCase(categoryRepo, clock);
    const getCategory = new GetCategoryUseCase(categoryRepo);
    const listProducts = new ListProductsUseCase(productRepo);
    const archiveProduct = new ArchiveProductUseCase(productRepo, clock);
    const getReadyGift = new GetReadyGiftUseCase(readyGiftRepo);
    const updateReadyGift = new UpdateReadyGiftUseCase(
      readyGiftRepo,
      productRepo,
      txManager,
      clock,
    );

    const updatedCat = await updateCategory.execute({
      id: category.id,
      name: 'Chocolates Artesanais',
      isActive: false,
    });
    expect(updatedCat.slug).toBe('chocolates-artesanais');
    expect(updatedCat.isActive).toBe(false);

    // Inactive category is hidden on storefront
    await expect(
      getCategory.execute('chocolates-artesanais', { activeOnly: true }),
    ).rejects.toThrow(EntityNotFoundDomainException);

    // Rejects invalid price range
    await expect(
      listProducts.execute(1, 20, { minPrice: 5000, maxPrice: 1000 }),
    ).rejects.toThrow(ValidationDomainException);

    // Draft ReadyGift hidden from store until published
    await expect(
      getReadyGift.execute('kit-doce', { publishedOnly: true }),
    ).rejects.toThrow(EntityNotFoundDomainException);

    const publishedGift = await updateReadyGift.execute({
      id: readyGift.id,
      status: ReadyGiftStatus.PUBLISHED,
    });
    expect(publishedGift.status).toBe(ReadyGiftStatus.PUBLISHED);

    const storeGift = await getReadyGift.execute('kit-doce', {
      publishedOnly: true,
    });
    expect(storeGift.id).toBe(readyGift.id);

    const archived = await archiveProduct.execute(product.id);
    expect(archived.status).toBe(ProductStatus.ARCHIVED);

    // Archiving referenced product prevents re-publishing ReadyGift
    await expect(
      updateReadyGift.execute({
        id: readyGift.id,
        status: ReadyGiftStatus.PUBLISHED,
      }),
    ).rejects.toThrow(ValidationDomainException);
  });
});
