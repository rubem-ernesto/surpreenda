import { Inject, Injectable } from '@nestjs/common';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import { OrderOutput, toOrderOutput } from '../mappers/order-output.mapper';
import {
  AdminOrderFilters,
  ORDER_REPOSITORY_PORT,
  OrderRepositoryPort,
} from '../ports/order-repository.port';

@Injectable()
export class ListAdminOrdersUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY_PORT)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  public async execute(
    page?: number,
    limit?: number,
    filters?: AdminOrderFilters,
  ): Promise<PaginatedResult<OrderOutput>> {
    const pagination = normalizePagination(page, limit);
    const result = await this.orderRepository.findManyForAdmin(pagination, filters);

    return {
      ...result,
      items: result.items.map(toOrderOutput),
    };
  }
}
