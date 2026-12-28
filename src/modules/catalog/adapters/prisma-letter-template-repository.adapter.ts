import { Injectable } from '@nestjs/common';
import { LetterTemplate as PrismaLetterTemplate, Prisma } from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import {
  LetterTemplateFilters,
  LetterTemplateRepositoryPort,
} from '../application/ports/letter-template-repository.port';
import { LetterTemplate } from '../domain/entities/letter-template.entity';

@Injectable()
export class PrismaLetterTemplateRepositoryAdapter
  implements LetterTemplateRepositoryPort
{
  constructor(private readonly prisma: PrismaService) {}

  public async save(template: LetterTemplate): Promise<void> {
    await this.prisma.getClient().letterTemplate.upsert({
      where: { id: template.id },
      create: {
        id: template.id,
        title: template.title,
        occasion: template.occasion,
        body: template.body,
        isActive: template.isActive,
        createdAt: template.createdAt,
        updatedAt: template.updatedAt,
      },
      update: {
        title: template.title,
        occasion: template.occasion,
        body: template.body,
        isActive: template.isActive,
        updatedAt: template.updatedAt,
      },
    });
  }

  public async findById(id: string): Promise<LetterTemplate | null> {
    const record = await this.prisma
      .getClient()
      .letterTemplate.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  public async findMany(
    pagination: PaginationParams,
    filters?: LetterTemplateFilters,
  ): Promise<PaginatedResult<LetterTemplate>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;
    const occasion = filters?.occasion?.trim();
    const search = filters?.search?.trim();

    const where: Prisma.LetterTemplateWhereInput = {
      ...(filters?.isActive !== undefined ? { isActive: filters.isActive } : {}),
      ...(occasion ? { occasion: { contains: occasion, mode: 'insensitive' } } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { occasion: { contains: search, mode: 'insensitive' } },
              { body: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [records, total] = await Promise.all([
      client.letterTemplate.findMany({
        where,
        skip,
        take: pagination.limit,
        orderBy: { createdAt: 'desc' },
      }),
      client.letterTemplate.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  private toDomain(record: PrismaLetterTemplate): LetterTemplate {
    return LetterTemplate.rehydrate({
      id: record.id,
      title: record.title,
      occasion: record.occasion,
      body: record.body,
      isActive: record.isActive,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
