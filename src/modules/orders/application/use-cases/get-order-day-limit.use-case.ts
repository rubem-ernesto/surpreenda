import { Inject, Injectable } from '@nestjs/common';
import {
  ORDER_SETTINGS_REPOSITORY_PORT,
  OrderSettingsRepositoryPort,
  OrderSettingsState,
} from '../ports/order-settings-repository.port';

@Injectable()
export class GetOrderDayLimitUseCase {
  constructor(
    @Inject(ORDER_SETTINGS_REPOSITORY_PORT)
    private readonly orderSettingsRepository: OrderSettingsRepositoryPort,
  ) {}

  public async execute(): Promise<OrderSettingsState> {
    return this.orderSettingsRepository.getSettings();
  }
}
