import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Quantity } from '../../../shared/domain/value-objects/quantity.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { CustomGiftRepositoryPort } from '../application/ports/custom-gift-repository.port';
import { CustomGift } from '../domain/entities/custom-gift.entity';

type PrismaCustomGiftWithItems = Prisma.CustomGiftGetPayload<{
  include: { items: true };
}>;

@Injectable()
export class PrismaCustomGiftRepositoryAdapter
  implements CustomGiftRepositoryPort
{
  constructor(private readonly prisma: PrismaService) {}

  public async save(customGift: CustomGift): Promise<void> {
    const client = this.prisma.getClient();

    await client.customGift.upsert({
      where: { id: customGift.id },
      create: {
        id: customGift.id,
        userId: customGift.userId,
        name: customGift.name,
        createdAt: customGift.createdAt,
        updatedAt: customGift.updatedAt,
        items: {
          create: customGift.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity.value,
          })),
        },
      },
      update: {
        name: customGift.name,
        updatedAt: customGift.updatedAt,
        items: {
          deleteMany: {},
          create: customGift.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity.value,
          })),
        },
      },
    });
  }

  public async findById(id: string): Promise<CustomGift | null> {
    const record = await this.prisma.getClient().customGift.findUnique({
      where: { id },
      include: { items: true },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findByIds(ids: string[]): Promise<CustomGift[]> {
    if (ids.length === 0) {
      return [];
    }
    const records = await this.prisma.getClient().customGift.findMany({
      where: { id: { in: ids } },
      include: { items: true },
    });
    return records.map((record) => this.toDomain(record));
  }

  public async deleteByIds(ids: string[]): Promise<void> {
    if (ids.length === 0) {
      return;
    }
    await this.prisma.getClient().customGift.deleteMany({
      where: { id: { in: ids } },
    });
  }

  private toDomain(record: PrismaCustomGiftWithItems): CustomGift {
    return CustomGift.rehydrate({
      id: record.id,
      userId: record.userId,
      name: record.name,
      items: record.items.map((item) => ({
        productId: item.productId,
        quantity: Quantity.create(item.quantity),
      })),
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
