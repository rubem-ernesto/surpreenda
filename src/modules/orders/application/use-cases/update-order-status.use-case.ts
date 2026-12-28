import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import { OrderStatus } from '../../domain/entities/order.entity';
import { ScheduledDeliveryDate } from '../../domain/value-objects/scheduled-delivery-date.vo';
import { assertOrderDaySlotAvailable } from '../helpers/order-day-limit.helper';
import { OrderOutput, toOrderOutput } from '../mappers/order-output.mapper';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';
import {
  ORDER_SETTINGS_REPOSITORY_PORT,
  OrderSettingsRepositoryPort,
} from '../ports/order-settings-repository.port';

@Injectable()
export class UpdateOrderStatusUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
    @Inject(ORDER_SETTINGS_REPOSITORY_PORT)
    private readonly orderSettingsRepository: OrderSettingsRepositoryPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(params: {
    orderId: string;
    status: OrderStatus;
  }): Promise<OrderOutput> {
    const updatedOrder = await this.transactionManager.run(async () => {
      const order = await this.orderRepository.findById(params.orderId);
      if (!order) {
        throw new EntityNotFoundDomainException('Order', params.orderId);
      }

      const reactivatingCancelledOrder =
        order.status === OrderStatus.CANCELLED &&
        params.status !== OrderStatus.CANCELLED;

      if (reactivatingCancelledOrder && order.items.some((item) => item.itemType !== 'PRODUCT')) {
        await assertOrderDaySlotAvailable({
          scheduledDate: ScheduledDeliveryDate.fromDate(order.scheduledDeliveryDate),
          orderRepository: this.orderRepository,
          orderSettingsRepository: this.orderSettingsRepository,
        });
      }

      order.updateStatus(params.status, this.clock.now());
      await this.orderRepository.save(order);
      return order;
    });

    return toOrderOutput(updatedOrder);
  }
}
