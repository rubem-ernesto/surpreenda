import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Quantity } from '../../../shared/domain/value-objects/quantity.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { CartRepositoryPort } from '../application/ports/cart-repository.port';
import { Cart, CartItemType } from '../domain/entities/cart.entity';

type PrismaCartWithItems = Prisma.CartGetPayload<{
  include: { items: true };
}>;

@Injectable()
export class PrismaCartRepositoryAdapter implements CartRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async findByUserId(userId: string): Promise<Cart | null> {
    const record = await this.prisma.getClient().cart.findUnique({
      where: { userId },
      include: { items: { orderBy: { createdAt: 'asc' } } },
    });
    return record ? this.toDomain(record) : null;
  }

  public async save(cart: Cart): Promise<void> {
    const client = this.prisma.getClient();

    await client.cart.upsert({
      where: { id: cart.id },
      create: {
        id: cart.id,
        userId: cart.userId,
        createdAt: cart.createdAt,
        updatedAt: cart.updatedAt,
        items: {
          create: cart.items.map((item) => ({
            id: item.id,
            itemType: item.itemType,
            productId: item.productId ?? null,
            readyGiftId: item.readyGiftId,
            customGiftId: item.customGiftId,
            quantity: item.quantity.value,
            letterTemplateId: item.letterTemplateId,
            customMessage: item.customMessage,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          })),
        },
      },
      update: {
        updatedAt: cart.updatedAt,
        items: {
          deleteMany: {},
          create: cart.items.map((item) => ({
            id: item.id,
            itemType: item.itemType,
            productId: item.productId ?? null,
            readyGiftId: item.readyGiftId,
            customGiftId: item.customGiftId,
            quantity: item.quantity.value,
            letterTemplateId: item.letterTemplateId,
            customMessage: item.customMessage,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          })),
        },
      },
    });
  }

  private toDomain(record: PrismaCartWithItems): Cart {
    return Cart.rehydrate({
      id: record.id,
      userId: record.userId,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      items: record.items.map((item) => ({
        id: item.id,
        itemType: item.itemType as CartItemType,
        productId: item.productId,
        readyGiftId: item.readyGiftId,
        customGiftId: item.customGiftId,
        quantity: Quantity.create(item.quantity),
        letterTemplateId: item.letterTemplateId,
        customMessage: item.customMessage,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      })),
    });
  }
}
