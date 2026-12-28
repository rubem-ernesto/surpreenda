import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { Quantity } from '../../../shared/domain/value-objects/quantity.vo';
import { Slug } from '../../../shared/domain/value-objects/slug.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import {
  ReadyGiftFilters,
  ReadyGiftRepositoryPort,
} from '../application/ports/ready-gift-repository.port';
import { ReadyGift, ReadyGiftStatus } from '../domain/entities/ready-gift.entity';
import { buildCatalogOrderBy, buildPriceFilter } from './catalog-query.helper';

type PrismaReadyGiftWithItems = Prisma.ReadyGiftGetPayload<{
  include: { items: true };
}>;

@Injectable()
export class PrismaReadyGiftRepositoryAdapter implements ReadyGiftRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async save(readyGift: ReadyGift): Promise<void> {
    const client = this.prisma.getClient();

    await client.readyGift.upsert({
      where: { id: readyGift.id },
      create: {
        id: readyGift.id,
        name: readyGift.name,
        slug: readyGift.slug.value,
        description: readyGift.description,
        priceAmount: readyGift.price.amount,
        priceCurrency: readyGift.price.currency,
        coverImagePublicId: readyGift.coverImagePublicId,
        coverImageUrl: readyGift.coverImageUrl,
        status: readyGift.status,
        createdAt: readyGift.createdAt,
        updatedAt: readyGift.updatedAt,
        items: {
          create: readyGift.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity.value,
          })),
        },
      },
      update: {
        name: readyGift.name,
        slug: readyGift.slug.value,
        description: readyGift.description,
        priceAmount: readyGift.price.amount,
        priceCurrency: readyGift.price.currency,
        coverImagePublicId: readyGift.coverImagePublicId,
        coverImageUrl: readyGift.coverImageUrl,
        status: readyGift.status,
        updatedAt: readyGift.updatedAt,
        items: {
          deleteMany: {},
          create: readyGift.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity.value,
          })),
        },
      },
    });
  }

  public async findById(id: string): Promise<ReadyGift | null> {
    const record = await this.prisma.getClient().readyGift.findUnique({
      where: { id },
      include: { items: true },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findBySlug(slug: string): Promise<ReadyGift | null> {
    const record = await this.prisma.getClient().readyGift.findUnique({
      where: { slug },
      include: { items: true },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findMany(
    pagination: PaginationParams,
    filters?: ReadyGiftFilters,
  ): Promise<PaginatedResult<ReadyGift>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;
    const search = filters?.search?.trim();
    const priceAmount = buildPriceFilter(filters?.minPrice, filters?.maxPrice);

    const statusFilter: Prisma.ReadyGiftWhereInput['status'] = filters?.status
      ? filters.status
      : filters?.excludeArchived
        ? { not: ReadyGiftStatus.ARCHIVED }
        : undefined;

    const where: Prisma.ReadyGiftWhereInput = {
      ...(statusFilter !== undefined ? { status: statusFilter } : {}),
      ...(priceAmount ? { priceAmount } : {}),
      ...(filters?.productId
        ? { items: { some: { productId: filters.productId } } }
        : {}),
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
      client.readyGift.findMany({
        where,
        skip,
        take: pagination.limit,
        include: { items: true },
        orderBy: buildCatalogOrderBy(filters?.sortBy),
      }),
      client.readyGift.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  private toDomain(record: PrismaReadyGiftWithItems): ReadyGift {
    return ReadyGift.rehydrate({
      id: record.id,
      name: record.name,
      slug: Slug.fromText(record.slug),
      description: record.description,
      price: Money.create(record.priceAmount, record.priceCurrency),
      coverImagePublicId: record.coverImagePublicId,
      coverImageUrl: record.coverImageUrl,
      status: record.status as ReadyGiftStatus,
      items: record.items.map((item) => ({
        productId: item.productId,
        quantity: Quantity.create(item.quantity),
      })),
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
