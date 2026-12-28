import { Injectable } from '@nestjs/common';
import {
  ActorType as PrismaActorType,
  MediaUpload as PrismaMediaUpload,
  MediaUploadPurpose as PrismaMediaUploadPurpose,
  MediaUploadStatus as PrismaMediaUploadStatus,
  Prisma,
} from '@prisma/client';
import {
  PaginatedResult,
  PaginationParams,
} from '../../../shared/application/pagination/pagination';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { ActorType } from '../../identity/application/ports/token-service.port';
import {
  MediaUploadRepositoryPort,
  ProductMediaUploadFilters,
} from '../application/ports/media-upload-repository.port';
import {
  MediaUpload,
  MediaUploadPurpose,
  MediaUploadStatus,
} from '../domain/entities/media-upload.entity';

@Injectable()
export class PrismaMediaUploadRepositoryAdapter
  implements MediaUploadRepositoryPort
{
  constructor(private readonly prisma: PrismaService) {}

  public async save(upload: MediaUpload): Promise<void> {
    const client = this.prisma.getClient();
    const data = {
      productId: upload.productId,
      storeId: upload.storeId,
      purpose: upload.purpose as PrismaMediaUploadPurpose,
      status: upload.status as PrismaMediaUploadStatus,
      requestedById: upload.requestedById,
      requestedByActorType: upload.requestedByActorType as PrismaActorType,
      provider: upload.provider,
      storageKey: upload.storageKey,
      fileName: upload.fileName,
      contentType: upload.contentType,
      declaredSizeBytes: upload.declaredSizeBytes,
      actualSizeBytes: upload.actualSizeBytes,
      assetUrl: upload.assetUrl,
      width: upload.width,
      height: upload.height,
      format: upload.format,
      altText: upload.altText,
      sortOrder: upload.sortOrder,
      failureReason: upload.failureReason,
      expiresAt: upload.expiresAt,
      completedAt: upload.completedAt,
      deletedAt: upload.deletedAt,
      lastWebhookEventKey: upload.lastWebhookEventKey,
      updatedAt: upload.updatedAt,
    };

    await client.mediaUpload.upsert({
      where: { id: upload.id },
      create: {
        id: upload.id,
        ...data,
        createdAt: upload.createdAt,
      },
      update: data,
    });
  }

  public async findById(id: string): Promise<MediaUpload | null> {
    const record = await this.prisma.getClient().mediaUpload.findUnique({
      where: { id },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findByStorageKey(storageKey: string): Promise<MediaUpload | null> {
    const record = await this.prisma.getClient().mediaUpload.findUnique({
      where: { storageKey },
    });
    return record ? this.toDomain(record) : null;
  }

  public async findByProductId(
    productId: string,
    pagination: PaginationParams,
    filters?: ProductMediaUploadFilters,
  ): Promise<PaginatedResult<MediaUpload>> {
    const client = this.prisma.getClient();
    const skip = (pagination.page - 1) * pagination.limit;

    const statusWhere: Prisma.MediaUploadWhereInput['status'] = filters?.status
      ? (filters.status as PrismaMediaUploadStatus)
      : filters?.includeDeleted
        ? undefined
        : { not: PrismaMediaUploadStatus.DELETED };

    const where: Prisma.MediaUploadWhereInput = {
      productId,
      ...(statusWhere !== undefined ? { status: statusWhere } : {}),
    };

    const [records, total] = await Promise.all([
      client.mediaUpload.findMany({
        where,
        skip,
        take: pagination.limit,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      client.mediaUpload.count({ where }),
    ]);

    return {
      items: records.map((record) => this.toDomain(record)),
      total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.max(1, Math.ceil(total / pagination.limit)),
    };
  }

  private toDomain(record: PrismaMediaUpload): MediaUpload {
    return MediaUpload.rehydrate({
      id: record.id,
      productId: record.productId,
      storeId: record.storeId,
      purpose: record.purpose as MediaUploadPurpose,
      status: record.status as MediaUploadStatus,
      requestedById: record.requestedById,
      requestedByActorType: record.requestedByActorType as ActorType,
      provider: record.provider,
      storageKey: record.storageKey,
      fileName: record.fileName,
      contentType: record.contentType,
      declaredSizeBytes: record.declaredSizeBytes,
      actualSizeBytes: record.actualSizeBytes,
      assetUrl: record.assetUrl,
      width: record.width,
      height: record.height,
      format: record.format,
      altText: record.altText,
      sortOrder: record.sortOrder,
      failureReason: record.failureReason,
      expiresAt: record.expiresAt,
      completedAt: record.completedAt,
      deletedAt: record.deletedAt,
      lastWebhookEventKey: record.lastWebhookEventKey,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
