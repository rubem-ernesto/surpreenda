import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import {
  DEFAULT_ORDER_DAY_LIMIT,
  OrderSettingsRepositoryPort,
  OrderSettingsState,
} from '../application/ports/order-settings-repository.port';

@Injectable()
export class PrismaOrderSettingsRepositoryAdapter
  implements OrderSettingsRepositoryPort
{
  private static readonly DEFAULT_ROW_ID = 'default';

  constructor(private readonly prisma: PrismaService) {}

  public async getSettings(): Promise<OrderSettingsState> {
    const record = await this.prisma.getClient().orderSettings.findUnique({
      where: { id: PrismaOrderSettingsRepositoryAdapter.DEFAULT_ROW_ID },
    });

    if (!record) {
      return {
        dailyOrderLimit: DEFAULT_ORDER_DAY_LIMIT,
        updatedByAdminId: null,
        updatedAt: null,
      };
    }

    return {
      dailyOrderLimit: record.dailyOrderLimit,
      updatedByAdminId: record.updatedByAdminId,
      updatedAt: record.updatedAt,
    };
  }

  public async updateDailyOrderLimit(params: {
    dailyOrderLimit: number;
    adminId: string;
    now: Date;
  }): Promise<OrderSettingsState> {
    const record = await this.prisma.getClient().orderSettings.upsert({
      where: { id: PrismaOrderSettingsRepositoryAdapter.DEFAULT_ROW_ID },
      create: {
        id: PrismaOrderSettingsRepositoryAdapter.DEFAULT_ROW_ID,
        dailyOrderLimit: params.dailyOrderLimit,
        updatedByAdminId: params.adminId,
        updatedAt: params.now,
      },
      update: {
        dailyOrderLimit: params.dailyOrderLimit,
        updatedByAdminId: params.adminId,
        updatedAt: params.now,
      },
    });

    return {
      dailyOrderLimit: record.dailyOrderLimit,
      updatedByAdminId: record.updatedByAdminId,
      updatedAt: record.updatedAt,
    };
  }
}
