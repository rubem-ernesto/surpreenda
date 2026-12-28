import { Inject, Injectable } from '@nestjs/common';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { OrderOutput, toOrderOutput } from '../mappers/order-output.mapper';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

@Injectable()
export class GetAdminOrderDetailsUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  public async execute(orderId: string): Promise<OrderOutput> {
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new EntityNotFoundDomainException('Order', orderId);
    }
    return toOrderOutput(order);
  }
}
