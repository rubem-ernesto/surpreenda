import { Injectable } from '@nestjs/common';
import { Recipient as PrismaRecipient } from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { RecipientRepositoryPort } from '../application/ports/recipient-repository.port';
import { Recipient } from '../domain/entities/recipient.entity';

@Injectable()
export class PrismaRecipientRepositoryAdapter implements RecipientRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async save(recipient: Recipient): Promise<void> {
    await this.prisma.getClient().recipient.upsert({
      where: { id: recipient.id },
      create: {
        id: recipient.id,
        userId: recipient.userId,
        fullName: recipient.fullName,
        phone: recipient.phone,
        addressLine: recipient.addressLine,
        municipality: recipient.municipality,
        province: recipient.province,
        deliveryNotes: recipient.deliveryNotes,
        createdAt: recipient.createdAt,
        updatedAt: recipient.updatedAt,
      },
      update: {
        fullName: recipient.fullName,
        phone: recipient.phone,
        addressLine: recipient.addressLine,
        municipality: recipient.municipality,
        province: recipient.province,
        deliveryNotes: recipient.deliveryNotes,
        updatedAt: recipient.updatedAt,
      },
    });
  }

  public async findById(id: string): Promise<Recipient | null> {
    const record = await this.prisma
      .getClient()
      .recipient.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  public async findManyByUserId(
    userId: string,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Recipient>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;

    const [records, total] = await Promise.all([
      client.recipient.findMany({
        where: { userId },
        skip,
        take: pagination.limit,
        orderBy: { createdAt: 'desc' },
      }),
      client.recipient.count({ where: { userId } }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  public async deleteById(id: string): Promise<void> {
    await this.prisma.getClient().recipient.delete({ where: { id } });
  }

  private toDomain(record: PrismaRecipient): Recipient {
    return Recipient.rehydrate({
      id: record.id,
      userId: record.userId,
      fullName: record.fullName,
      phone: record.phone,
      addressLine: record.addressLine,
      municipality: record.municipality,
      province: record.province,
      deliveryNotes: record.deliveryNotes,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
