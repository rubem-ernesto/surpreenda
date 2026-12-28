import { Injectable } from '@nestjs/common';
import { TransactionManagerPort } from '../application/ports/transaction-manager.port';
import { PrismaService } from '../infrastructure/prisma/prisma.service';

@Injectable()
export class PrismaTransactionManagerAdapter implements TransactionManagerPort {
  constructor(private readonly prisma: PrismaService) {}

  public run<T>(work: () => Promise<T>): Promise<T> {
    return this.prisma.runInTransaction(work);
  }
}
