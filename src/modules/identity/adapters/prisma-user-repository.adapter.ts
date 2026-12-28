import { Injectable } from '@nestjs/common';
import { User as PrismaUser } from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { Email } from '../../../shared/domain/value-objects/email.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { UserRepositoryPort } from '../application/ports/user-repository.port';
import { User, UserStatus } from '../domain/entities/user.entity';

@Injectable()
export class PrismaUserRepositoryAdapter implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  public async save(user: User): Promise<void> {
    const client = this.prisma.getClient();
    await client.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        email: user.email.value,
        phone: user.phone,
        fullName: user.fullName,
        passwordHash: user.passwordHash,
        status: user.status,
        emailVerifiedAt: user.emailVerifiedAt,
        phoneVerifiedAt: user.phoneVerifiedAt,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      update: {
        email: user.email.value,
        phone: user.phone,
        fullName: user.fullName,
        passwordHash: user.passwordHash,
        status: user.status,
        emailVerifiedAt: user.emailVerifiedAt,
        phoneVerifiedAt: user.phoneVerifiedAt,
        updatedAt: user.updatedAt,
      },
    });
  }

  public async findById(id: string): Promise<User | null> {
    const record = await this.prisma.getClient().user.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  public async findByEmail(email: string): Promise<User | null> {
    const record = await this.prisma.getClient().user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findMany(pagination: PaginationParams): Promise<PaginatedResult<User>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;
    const [records, total] = await Promise.all([
      client.user.findMany({
        skip,
        take: pagination.limit,
        orderBy: { createdAt: 'desc' },
      }),
      client.user.count(),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  private toDomain(record: PrismaUser): User {
    return User.rehydrate({
      id: record.id,
      email: Email.create(record.email),
      phone: record.phone,
      fullName: record.fullName,
      passwordHash: record.passwordHash,
      status: record.status as UserStatus,
      emailVerifiedAt: record.emailVerifiedAt,
      phoneVerifiedAt: record.phoneVerifiedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
