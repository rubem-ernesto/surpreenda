import { Inject, Injectable } from '@nestjs/common';
import {
  EntityNotFoundDomainException,
  ForbiddenDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { OrderOutput, toOrderOutput } from '../mappers/order-output.mapper';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

@Injectable()
export class GetMyOrderDetailsUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  public async execute(userId: string, orderId: string): Promise<OrderOutput> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new EntityNotFoundDomainException('Order', orderId);
    }
    if (order.userId !== userId) {
      throw new ForbiddenDomainException('You are not allowed to view this order.');
    }

    return toOrderOutput(order);
  }
}
