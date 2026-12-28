import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import { DeliveryStatus } from '../../domain/entities/order.entity';
import { OrderOutput, toOrderOutput } from '../mappers/order-output.mapper';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

@Injectable()
export class UpdateOrderDeliveryStatusUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(params: {
    orderId: string;
    deliveryStatus: DeliveryStatus;
  }): Promise<OrderOutput> {
    const order = await this.orderRepository.findById(params.orderId);
    if (!order) {
      throw new EntityNotFoundDomainException('Order', params.orderId);
    }

    order.updateDeliveryStatus(params.deliveryStatus, this.clock.now());
    await this.orderRepository.save(order);

    return toOrderOutput(order);
  }
}
