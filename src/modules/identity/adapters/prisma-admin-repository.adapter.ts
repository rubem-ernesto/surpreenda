import { Injectable } from '@nestjs/common';
import { Admin as PrismaAdmin } from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { Email } from '../../../shared/domain/value-objects/email.vo';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { AdminRepositoryPort } from '../application/ports/admin-repository.port';
import { Admin, AdminRole, AdminStatus } from '../domain/entities/admin.entity';

@Injectable()
export class PrismaAdminRepositoryAdapter implements AdminRepositoryPort {
  private static readonly INITIAL_SETUP_LOCK_ID = 8421001;

  constructor(private readonly prisma: PrismaService) {}

  public async save(admin: Admin): Promise<void> {
    const client = this.prisma.getClient();
    await client.admin.upsert({
      where: { id: admin.id },
      create: {
        id: admin.id,
        email: admin.email.value,
        fullName: admin.fullName,
        passwordHash: admin.passwordHash,
        role: admin.role,
        status: admin.status,
        createdAt: admin.createdAt,
        updatedAt: admin.updatedAt,
      },
      update: {
        email: admin.email.value,
        fullName: admin.fullName,
        passwordHash: admin.passwordHash,
        role: admin.role,
        status: admin.status,
        updatedAt: admin.updatedAt,
      },
    });
  }

  public count(): Promise<number> {
    return this.prisma.getClient().admin.count();
  }

  public countActiveSuperAdmins(): Promise<number> {
    return this.prisma.getClient().admin.count({
      where: {
        role: AdminRole.SUPER_ADMIN,
        status: AdminStatus.ACTIVE,
      },
    });
  }

  public async createInitialSuperAdminIfEmpty(admin: Admin): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // Serialize concurrent initial setup calls so only one initial admin can ever be created.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${PrismaAdminRepositoryAdapter.INITIAL_SETUP_LOCK_ID})`;
      const existingCount = await tx.admin.count();
      if (existingCount > 0) {
        return false;
      }

      await tx.admin.create({
        data: {
          id: admin.id,
          email: admin.email.value,
          fullName: admin.fullName,
          passwordHash: admin.passwordHash,
          role: admin.role,
          status: admin.status,
          createdAt: admin.createdAt,
          updatedAt: admin.updatedAt,
        },
      });

      return true;
    });
  }

  public async findById(id: string): Promise<Admin | null> {
    const record = await this.prisma.getClient().admin.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  public async findByEmail(email: string): Promise<Admin | null> {
    const record = await this.prisma.getClient().admin.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findMany(pagination: PaginationParams): Promise<PaginatedResult<Admin>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;
    const [records, total] = await Promise.all([
      client.admin.findMany({
        skip,
        take: pagination.limit,
        orderBy: { createdAt: 'desc' },
      }),
      client.admin.count(),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  private toDomain(record: PrismaAdmin): Admin {
    return Admin.rehydrate({
      id: record.id,
      email: Email.create(record.email),
      fullName: record.fullName,
      passwordHash: record.passwordHash,
      role: record.role as AdminRole,
      status: record.status as AdminStatus,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
