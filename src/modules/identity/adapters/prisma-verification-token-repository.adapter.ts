import { Injectable } from '@nestjs/common';
import { VerificationToken as PrismaVerificationToken } from '@prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { VerificationTokenRepositoryPort } from '../application/ports/verification-token-repository.port';
import {
  VerificationPurpose,
  VerificationToken,
} from '../domain/entities/verification-token.entity';

@Injectable()
export class PrismaVerificationTokenRepositoryAdapter
  implements VerificationTokenRepositoryPort
{
  constructor(private readonly prisma: PrismaService) {}

  public async save(token: VerificationToken): Promise<void> {
    await this.prisma.getClient().verificationToken.upsert({
      where: { id: token.id },
      create: {
        id: token.id,
        userId: token.userId,
        purpose: token.purpose,
        channelTarget: token.channelTarget,
        tokenHash: token.tokenHash,
        expiresAt: token.expiresAt,
        consumedAt: token.consumedAt,
        createdAt: token.createdAt,
      },
      update: {
        consumedAt: token.consumedAt,
      },
    });
  }

  public async findLatestActive(
    userId: string,
    purpose: VerificationPurpose,
  ): Promise<VerificationToken | null> {
    const record = await this.prisma.getClient().verificationToken.findFirst({
      where: {
        userId,
        purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    return record ? this.toDomain(record) : null;
  }

  public async invalidateAllActive(
    userId: string,
    purpose: VerificationPurpose,
    now: Date,
  ): Promise<void> {
    await this.prisma.getClient().verificationToken.updateMany({
      where: {
        userId,
        purpose,
        consumedAt: null,
      },
      data: {
        consumedAt: now,
      },
    });
  }

  private toDomain(record: PrismaVerificationToken): VerificationToken {
    return VerificationToken.rehydrate({
      id: record.id,
      userId: record.userId,
      purpose: record.purpose as VerificationPurpose,
      channelTarget: record.channelTarget,
      tokenHash: record.tokenHash,
      expiresAt: record.expiresAt,
      consumedAt: record.consumedAt,
      createdAt: record.createdAt,
    });
  }
}
