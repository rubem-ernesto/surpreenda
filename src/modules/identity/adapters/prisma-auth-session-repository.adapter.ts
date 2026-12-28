import { Injectable } from '@nestjs/common';
import { AuthSession as PrismaAuthSession } from '@prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { AuthSessionRepositoryPort } from '../application/ports/auth-session-repository.port';
import {
  AuthSession,
  SessionActorType,
} from '../domain/entities/auth-session.entity';

@Injectable()
export class PrismaAuthSessionRepositoryAdapter
  implements AuthSessionRepositoryPort
{
  constructor(private readonly prisma: PrismaService) {}

  public async save(session: AuthSession): Promise<void> {
    await this.prisma.getClient().authSession.upsert({
      where: { id: session.id },
      create: {
        id: session.id,
        subjectId: session.subjectId,
        actorType: session.actorType,
        refreshTokenHash: session.refreshTokenHash,
        expiresAt: session.expiresAt,
        revokedAt: session.revokedAt,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
      },
      update: {
        refreshTokenHash: session.refreshTokenHash,
        expiresAt: session.expiresAt,
        revokedAt: session.revokedAt,
        updatedAt: session.updatedAt,
      },
    });
  }

  public async findById(id: string): Promise<AuthSession | null> {
    const record = await this.prisma
      .getClient()
      .authSession.findUnique({ where: { id } });
    return record ? this.toDomain(record) : null;
  }

  public async revokeAllForSubject(
    subjectId: string,
    actorType: SessionActorType,
    revokedAt: Date,
  ): Promise<void> {
    await this.prisma.getClient().authSession.updateMany({
      where: {
        subjectId,
        actorType,
        revokedAt: null,
      },
      data: {
        revokedAt,
        updatedAt: revokedAt,
      },
    });
  }

  private toDomain(record: PrismaAuthSession): AuthSession {
    return AuthSession.rehydrate({
      id: record.id,
      subjectId: record.subjectId,
      actorType: record.actorType as SessionActorType,
      refreshTokenHash: record.refreshTokenHash,
      expiresAt: record.expiresAt,
      revokedAt: record.revokedAt,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    });
  }
}
