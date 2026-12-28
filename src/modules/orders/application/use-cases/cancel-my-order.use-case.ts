import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ForbiddenDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import { OrderOutput, toOrderOutput } from '../mappers/order-output.mapper';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

@Injectable()
export class CancelMyOrderUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(userId: string, orderId: string): Promise<OrderOutput> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new EntityNotFoundDomainException('Order', orderId);
    }

    if (order.userId !== userId) {
      throw new ForbiddenDomainException('You are not allowed to cancel this order.');
    }

    order.cancelByCustomer(this.clock.now());
    await this.orderRepository.save(order);

    return toOrderOutput(order);
  }
}
