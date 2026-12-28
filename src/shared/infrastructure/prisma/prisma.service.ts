import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly transactionStorage = new AsyncLocalStorage<Prisma.TransactionClient>();

  public async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  public async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }

  public getClient(): Prisma.TransactionClient | PrismaClient {
    return this.transactionStorage.getStore() ?? this;
  }

  public async runInTransaction<T>(work: () => Promise<T>): Promise<T> {
    const activeTransaction = this.transactionStorage.getStore();
    if (activeTransaction) {
      return work();
    }

    return this.$transaction((tx) => this.transactionStorage.run(tx, work));
  }
}
