import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import { StoreExistencePort } from '../application/ports/store-existence.port';

@Injectable()
export class PrismaStoreExistenceAdapter implements StoreExistencePort {
  constructor(private readonly prisma: PrismaService) {}
  async exists(id: string): Promise<boolean> {
    return Boolean(await this.prisma.store.findUnique({ where: { id }, select: { id: true } }));
  }
}
