import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { Quantity } from '../../../shared/domain/value-objects/quantity.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import {
  AdminOrderFilters,
  OrderRepositoryPort,
} from '../application/ports/order-repository.port';
import {
  DeliveryStatus,
  Order,
  OrderItemType,
  OrderStatus,
  PaymentStatus,
} from '../domain/entities/order.entity';

type PrismaOrderFull = Prisma.OrderGetPayload<{
  include: {
    items: { include: { components: true } };
    paymentRecord: true;
  };
}>;

@Injectable()
export class PrismaOrderRepositoryAdapter implements OrderRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async save(order: Order): Promise<void> {
    const client = this.prisma.getClient();
    const existing = await client.order.findUnique({
      where: { id: order.id },
      select: { id: true },
    });

    const recipient = order.recipientSnapshot;
    const payment = order.paymentRecord;

    if (!existing) {
      await client.order.create({
        data: {
          id: order.id,
          orderNumber: order.orderNumber,
          userId: order.userId,
          status: order.status,
          deliveryStatus: order.deliveryStatus,
          scheduledDeliveryDate: order.scheduledDeliveryDate,
          deliveredAt: order.deliveredAt,
          sourceRecipientId: recipient.sourceRecipientId,
          recipientFullName: recipient.fullName,
          recipientPhone: recipient.phone,
          recipientAddressLine: recipient.addressLine,
          recipientMunicipality: recipient.municipality,
          recipientProvince: recipient.province,
          recipientDeliveryNotes: recipient.deliveryNotes,
          totalAmount: order.totalAmount.amount,
          currency: order.totalAmount.currency,
          placedAt: order.placedAt,
          updatedAt: order.updatedAt,
          items: {
            create: order.items.map((item) => ({
              id: item.id,
              itemType: item.itemType,
              sourceReadyGiftId: item.sourceReadyGiftId,
              sourceCustomGiftId: item.sourceCustomGiftId,
              titleSnapshot: item.titleSnapshot,
              unitPriceAmount: item.unitPrice.amount,
              currency: item.unitPrice.currency,
              quantity: item.quantity.value,
              lineTotalAmount: item.lineTotalAmount,
              letterTemplateId: item.letterTemplateId,
              letterTitleSnapshot: item.letterTitleSnapshot,
              letterBodySnapshot: item.letterBodySnapshot,
              customMessage: item.customMessage,
              components: {
                create: item.components.map((component) => ({
                  id: component.id,
                  sourceProductId: component.sourceProductId,
                  productNameSnapshot: component.productNameSnapshot,
                  unitPriceAmount: component.unitPrice.amount,
                  currency: component.unitPrice.currency,
                  quantity: component.quantity.value,
                })),
              },
            })),
          },
          paymentRecord: {
            create: {
              id: payment.id,
              methodDescription: payment.methodDescription,
              externalReference: payment.externalReference,
              amount: payment.amount.amount,
              currency: payment.amount.currency,
              status: payment.status,
              confirmedByAdminId: payment.confirmedByAdminId,
              confirmedAt: payment.confirmedAt,
              notes: payment.notes,
              createdAt: payment.createdAt,
              updatedAt: payment.updatedAt,
            },
          },
        },
      });
      return;
    }

    await client.order.update({
      where: { id: order.id },
      data: {
        status: order.status,
        deliveryStatus: order.deliveryStatus,
        deliveredAt: order.deliveredAt,
        updatedAt: order.updatedAt,
        paymentRecord: {
          update: {
            externalReference: payment.externalReference,
            status: payment.status,
            confirmedByAdminId: payment.confirmedByAdminId,
            confirmedAt: payment.confirmedAt,
            notes: payment.notes,
            updatedAt: payment.updatedAt,
          },
        },
      },
    });
  }

  public async findById(id: string): Promise<Order | null> {
    const record = await this.prisma.getClient().order.findUnique({
      where: { id },
      include: {
        items: { include: { components: true } },
        paymentRecord: true,
      },
    });

    return record ? this.toDomain(record) : null;
  }

  public async findManyByUserId(
    userId: string,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Order>> {
    return this.findPaginated({ userId }, pagination);
  }

  public async findManyForAdmin(
    pagination: PaginationParams,
    filters?: AdminOrderFilters,
  ): Promise<PaginatedResult<Order>> {
    const scheduledRangeFilter: Prisma.DateTimeFilter | undefined =
      filters?.scheduledFrom || filters?.scheduledTo
        ? {
            ...(filters.scheduledFrom ? { gte: filters.scheduledFrom } : {}),
            ...(filters.scheduledTo ? { lte: filters.scheduledTo } : {}),
          }
        : undefined;

    const where: Prisma.OrderWhereInput = {
      ...(filters?.status ? { status: filters.status } : {}),
      ...(filters?.deliveryStatus ? { deliveryStatus: filters.deliveryStatus } : {}),
      ...(filters?.paymentStatus
        ? { paymentRecord: { status: filters.paymentStatus } }
        : {}),
      ...(filters?.scheduledDeliveryDate
        ? { scheduledDeliveryDate: filters.scheduledDeliveryDate }
        : scheduledRangeFilter
          ? { scheduledDeliveryDate: scheduledRangeFilter }
          : {}),
    };

    return this.findPaginated(where, pagination);
  }

  public async lockScheduledDate(scheduledDeliveryDate: Date): Promise<void> {
    const dateNumber = Number(
      scheduledDeliveryDate.toISOString().slice(0, 10).replace(/-/g, ''),
    );
    const lockKey = 850000000 + dateNumber;
    await this.prisma
      .getClient()
      .$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;
  }

  public countActiveOrdersForDate(scheduledDeliveryDate: Date): Promise<number> {
    return this.prisma.getClient().order.count({
      where: {
        scheduledDeliveryDate,
        status: { not: OrderStatus.CANCELLED },
      },
    });
  }

  public async countActiveOrdersByDateRange(
    from: Date,
    to: Date,
  ): Promise<Map<string, number>> {
    const groups = await this.prisma.getClient().order.groupBy({
      by: ['scheduledDeliveryDate'],
      where: {
        scheduledDeliveryDate: { gte: from, lte: to },
        status: { not: OrderStatus.CANCELLED },
      },
      _count: { _all: true },
    });

    const counts = new Map<string, number>();
    for (const group of groups) {
      const isoDate = group.scheduledDeliveryDate.toISOString().slice(0, 10);
      counts.set(isoDate, group._count._all);
    }
    return counts;
  }

  private async findPaginated(
    where: Prisma.OrderWhereInput,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Order>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;

    const [records, total] = await Promise.all([
      client.order.findMany({
        where,
        skip,
        take: pagination.limit,
        orderBy: { placedAt: 'desc' },
        include: {
          items: { include: { components: true } },
          paymentRecord: true,
        },
      }),
      client.order.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  private toDomain(record: PrismaOrderFull): Order {
    if (!record.paymentRecord) {
      throw new Error(`Order ${record.id} is missing paymentRecord.`);
    }

    return Order.rehydrate({
      id: record.id,
      orderNumber: record.orderNumber,
      userId: record.userId,
      status: record.status as OrderStatus,
      deliveryStatus: record.deliveryStatus as DeliveryStatus,
      scheduledDeliveryDate: record.scheduledDeliveryDate,
      deliveredAt: record.deliveredAt,
      recipientSnapshot: {
        sourceRecipientId: record.sourceRecipientId,
        fullName: record.recipientFullName,
        phone: record.recipientPhone,
        addressLine: record.recipientAddressLine,
        municipality: record.recipientMunicipality,
        province: record.recipientProvince,
        deliveryNotes: record.recipientDeliveryNotes,
      },
      totalAmount: Money.create(record.totalAmount, record.currency),
      items: record.items.map((item) => ({
        id: item.id,
        itemType: item.itemType as OrderItemType,
        sourceReadyGiftId: item.sourceReadyGiftId,
        sourceCustomGiftId: item.sourceCustomGiftId,
        titleSnapshot: item.titleSnapshot,
        unitPrice: Money.create(item.unitPriceAmount, item.currency),
        quantity: Quantity.create(item.quantity),
        lineTotalAmount: item.lineTotalAmount,
        letterTemplateId: item.letterTemplateId,
        letterTitleSnapshot: item.letterTitleSnapshot,
        letterBodySnapshot: item.letterBodySnapshot,
        customMessage: item.customMessage,
        components: item.components.map((component) => ({
          id: component.id,
          sourceProductId: component.sourceProductId,
          productNameSnapshot: component.productNameSnapshot,
          unitPrice: Money.create(component.unitPriceAmount, component.currency),
          quantity: Quantity.create(component.quantity),
        })),
      })),
      paymentRecord: {
        id: record.paymentRecord.id,
        methodDescription: record.paymentRecord.methodDescription,
        externalReference: record.paymentRecord.externalReference,
        amount: Money.create(
          record.paymentRecord.amount,
          record.paymentRecord.currency,
        ),
        status: record.paymentRecord.status as PaymentStatus,
        confirmedByAdminId: record.paymentRecord.confirmedByAdminId,
        confirmedAt: record.paymentRecord.confirmedAt,
        notes: record.paymentRecord.notes,
        createdAt: record.paymentRecord.createdAt,
        updatedAt: record.paymentRecord.updatedAt,
      },
      placedAt: record.placedAt,
      updatedAt: record.updatedAt,
    });
  }
}
