import { Inject, Injectable } from '@nestjs/common';
import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ORDER_SETTINGS_REPOSITORY_PORT,
  OrderSettingsRepositoryPort,
  OrderSettingsState,
} from '../ports/order-settings-repository.port';

@Injectable()
export class UpdateOrderDayLimitUseCase {
  constructor(
    @Inject(ORDER_SETTINGS_REPOSITORY_PORT)
    private readonly orderSettingsRepository: OrderSettingsRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(params: {
    dailyOrderLimit: number;
    adminId: string;
  }): Promise<OrderSettingsState> {
    if (
      !Number.isInteger(params.dailyOrderLimit) ||
      params.dailyOrderLimit < 1 ||
      params.dailyOrderLimit > 1000
    ) {
      throw new ValidationDomainException(
        'dailyOrderLimit must be an integer between 1 and 1000.',
        'INVALID_ORDER_DAY_LIMIT',
      );
    }

    return this.orderSettingsRepository.updateDailyOrderLimit({
      dailyOrderLimit: params.dailyOrderLimit,
      adminId: params.adminId,
      now: this.clock.now(),
    });
  }
}
