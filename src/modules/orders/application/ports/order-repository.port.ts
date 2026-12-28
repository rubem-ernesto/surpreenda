import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import {
  DeliveryStatus,
  Order,
  OrderStatus,
  PaymentStatus,
} from '../../domain/entities/order.entity';

export const ORDER_REPOSITORY_PORT = Symbol('ORDER_REPOSITORY_PORT');

export interface AdminOrderFilters {
  status?: OrderStatus;
  deliveryStatus?: DeliveryStatus;
  paymentStatus?: PaymentStatus;
  scheduledDeliveryDate?: Date;
  scheduledFrom?: Date;
  scheduledTo?: Date;
}

export interface OrderRepositoryPort {
  save(order: Order): Promise<void>;
  findById(id: string): Promise<Order | null>;
  findManyByUserId(
    userId: string,
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Order>>;
  findManyForAdmin(
    pagination: PaginationParams,
    filters?: AdminOrderFilters,
  ): Promise<PaginatedResult<Order>>;
  lockScheduledDate(scheduledDeliveryDate: Date): Promise<void>;
  countActiveOrdersForDate(scheduledDeliveryDate: Date): Promise<number>;
  countActiveOrdersByDateRange(from: Date, to: Date): Promise<Map<string, number>>;
}
