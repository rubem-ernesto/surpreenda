import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import { OrderOutput, toOrderOutput } from '../mappers/order-output.mapper';
import {
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

@Injectable()
export class ListMyOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  public async execute(
    userId: string,
    page?: number,
    limit?: number,
  ): Promise<PaginatedResult<OrderOutput>> {
    const pagination = normalizePagination(page, limit);
    const result = await this.orderRepository.findManyByUserId(userId, pagination);

    return {
      ...result,
      items: result.items.map(toOrderOutput),
    };
  }
}
