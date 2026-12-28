import { categoryDescendantIds } from '../application/category-descendants';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import {
  ProductFilters,
  ProductRepositoryPort,
} from '../application/ports/product-repository.port';
import { Product, ProductStatus } from '../domain/entities/product.entity';
import { buildCatalogOrderBy, buildPriceFilter } from './catalog-query.helper';

type PrismaProductWithImages = Prisma.ProductGetPayload<{
  include: { images: true; store: true };
}>;

@Injectable()
export class PrismaProductRepositoryAdapter implements ProductRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async save(product: Product): Promise<void> {
    const client = this.prisma.getClient();

    await client.product.upsert({
      where: { id: product.id },
      create: {
        id: product.id,
        storeId: product.storeId,
        categoryId: product.categoryId,
        name: product.name,
        description: product.description,
        priceAmount: product.price.amount,
        priceCurrency: product.price.currency,
        status: product.status,
        isIndividuallySellable: product.isIndividuallySellable,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
        images: {
          create: product.images.map((image) => ({
            id: image.id,
            cloudinaryPublicId: image.cloudinaryPublicId,
            url: image.url,
            altText: image.altText,
            sortOrder: image.sortOrder,
            createdAt: image.createdAt,
          })),
        },
      },
      update: {
        categoryId: product.categoryId,
        name: product.name,
        description: product.description,
        priceAmount: product.price.amount,
        priceCurrency: product.price.currency,
        status: product.status,
        isIndividuallySellable: product.isIndividuallySellable,
        updatedAt: product.updatedAt,
        images: {
          deleteMany: {},
          create: product.images.map((image) => ({
            id: image.id,
            cloudinaryPublicId: image.cloudinaryPublicId,
            url: image.url,
            altText: image.altText,
            sortOrder: image.sortOrder,
            createdAt: image.createdAt,
          })),
        },
      },
    });
  }

  public async findById(id: string): Promise<Product | null> {
    const record = await this.prisma.getClient().product.findUnique({
      where: { id },
      include: { images: { orderBy: { sortOrder: 'asc' } }, store: true },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findByIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) {
      return [];
    }
    const records = await this.prisma.getClient().product.findMany({
      where: { id: { in: ids } },
      include: { images: { orderBy: { sortOrder: 'asc' } }, store: true },
    });
    return records.map((record) => this.toDomain(record));
  }

  public async findMany(
    pagination: PaginationParams,
    filters?: ProductFilters,
  ): Promise<PaginatedResult<Product>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;
    const search = filters?.search?.trim();
    const priceAmount = buildPriceFilter(filters?.minPrice, filters?.maxPrice);

    const statusFilter: Prisma.ProductWhereInput['status'] = filters?.status
      ? filters.status
      : filters?.excludeArchived
        ? { not: ProductStatus.ARCHIVED }
        : undefined;

    const categoryIds = filters?.categoryId
      ? filters.exactCategory ? [filters.categoryId] : categoryDescendantIds(filters.categoryId, await client.category.findMany({
          where: filters.activeStoresOnly ? { isActive: true } : undefined,
          select: { id: true, parentId: true },
        }))
      : undefined;

    const where: Prisma.ProductWhereInput = {
      ...(filters?.storeId ? { storeId: filters.storeId } : {}),
      ...(filters?.activeStoresOnly ? { store: { isActive: true } } : {}),
      ...(categoryIds ? { categoryId: { in: categoryIds } } : {}),
      ...(statusFilter !== undefined ? { status: statusFilter } : {}),
      ...(filters?.isIndividuallySellable !== undefined
        ? { isIndividuallySellable: filters.isIndividuallySellable }
        : {}),
      ...(priceAmount ? { priceAmount } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [records, total] = await Promise.all([
      client.product.findMany({
        where,
        skip,
        take: pagination.limit,
        include: { images: { orderBy: { sortOrder: 'asc' } }, store: true },
        orderBy: buildCatalogOrderBy(filters?.sortBy),
      }),
      client.product.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  private toDomain(record: PrismaProductWithImages): Product {
    return Product.rehydrate({
      id: record.id,
      storeId: record.storeId,
      storeActive: record.store.isActive,
      categoryId: record.categoryId,
      name: record.name,
      description: record.description,
      price: Money.create(record.priceAmount, record.priceCurrency),
      status: record.status as ProductStatus,
      isIndividuallySellable: record.isIndividuallySellable,
      images: record.images.map((img) => ({
        id: img.id,
        cloudinaryPublicId: img.cloudinaryPublicId,
        url: img.url,
        altText: img.altText,
        sortOrder: img.sortOrder,
        createdAt: img.createdAt,
      })),
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
