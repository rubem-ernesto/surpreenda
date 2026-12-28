import { Injectable } from '@nestjs/common';
import { Category as PrismaCategory, Prisma } from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { Slug } from '../../../shared/domain/value-objects/slug.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import {
  CategoryFilters,
  CategoryRepositoryPort,
} from '../application/ports/category-repository.port';
import { Category } from '../domain/entities/category.entity';

@Injectable()
export class PrismaCategoryRepositoryAdapter implements CategoryRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async save(category: Category): Promise<void> {
    const client = this.prisma.getClient();
    await client.category.upsert({
      where: { id: category.id },
      create: {
        id: category.id,
        parentId: category.parentId,
        name: category.name,
        slug: category.slug.value,
        description: category.description,
        isActive: category.isActive,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
      },
      update: {
        parentId: category.parentId,
        name: category.name,
        slug: category.slug.value,
        description: category.description,
        isActive: category.isActive,
        updatedAt: category.updatedAt,
      },
    });
  }

  public async findById(id: string): Promise<Category | null> {
    const record = await this.prisma.getClient().category.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  public async findBySlug(slug: string): Promise<Category | null> {
    const record = await this.prisma
      .getClient()
      .category.findUnique({ where: { slug } });
    return record ? this.toDomain(record) : null;
  }

  public async findMany(
    pagination: PaginationParams,
    filters?: CategoryFilters,
  ): Promise<PaginatedResult<Category>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;
    const search = filters?.search?.trim();

    const where: Prisma.CategoryWhereInput = {
      ...(filters?.isActive !== undefined ? { isActive: filters.isActive } : {}),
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
      client.category.findMany({
        where,
        skip,
        take: pagination.limit,
        orderBy: { name: 'asc' },
      }),
      client.category.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  private toDomain(record: PrismaCategory): Category {
    return Category.rehydrate({
      id: record.id,
      parentId: record.parentId,
      name: record.name,
      slug: Slug.fromText(record.slug),
      description: record.description,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
