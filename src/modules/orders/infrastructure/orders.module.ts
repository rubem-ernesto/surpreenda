import { Module } from '@nestjs/common';
import { CartModule } from '../../cart/infrastructure/cart.module';
import { CatalogModule } from '../../catalog/infrastructure/catalog.module';
import { CustomersModule } from '../../customers/infrastructure/customers.module';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { PrismaOrderRepositoryAdapter } from '../adapters/prisma-order-repository.adapter';
import { PrismaOrderSettingsRepositoryAdapter } from '../adapters/prisma-order-settings-repository.adapter';
import { ORDER_REPOSITORY_PORT } from '../application/ports/order-repository.port';
import { ORDER_SETTINGS_REPOSITORY_PORT } from '../application/ports/order-settings-repository.port';
import { CancelMyOrderUseCase } from '../application/use-cases/cancel-my-order.use-case';
import { CreateOrderFromCartUseCase } from '../application/use-cases/create-order-from-cart.use-case';
import { GetAdminOrderDetailsUseCase } from '../application/use-cases/get-admin-order-details.use-case';
import { GetMyOrderDetailsUseCase } from '../application/use-cases/get-my-order-details.use-case';
import { GetOrderAvailabilityUseCase } from '../application/use-cases/get-order-availability.use-case';
import { GetOrderDayLimitUseCase } from '../application/use-cases/get-order-day-limit.use-case';
import { ListAdminOrdersUseCase } from '../application/use-cases/list-admin-orders.use-case';
import { ListMyOrdersUseCase } from '../application/use-cases/list-my-orders.use-case';
import { UpdateOrderDayLimitUseCase } from '../application/use-cases/update-order-day-limit.use-case';
import { UpdateOrderDeliveryStatusUseCase } from '../application/use-cases/update-order-delivery-status.use-case';
import { UpdateOrderPaymentUseCase } from '../application/use-cases/update-order-payment.use-case';
import { UpdateOrderStatusUseCase } from '../application/use-cases/update-order-status.use-case';
import { AdminOrdersController } from '../presentation/controllers/admin-orders.controller';
import { CustomerOrdersController } from '../presentation/controllers/customer-orders.controller';

@Module({
  imports: [IdentityModule, CustomersModule, CatalogModule, CartModule],
  controllers: [CustomerOrdersController, AdminOrdersController],
  providers: [
    { provide: ORDER_REPOSITORY_PORT, useClass: PrismaOrderRepositoryAdapter },
    {
      provide: ORDER_SETTINGS_REPOSITORY_PORT,
      useClass: PrismaOrderSettingsRepositoryAdapter,
    },
    CreateOrderFromCartUseCase,
    ListMyOrdersUseCase,
    GetMyOrderDetailsUseCase,
    CancelMyOrderUseCase,
    GetOrderAvailabilityUseCase,
    ListAdminOrdersUseCase,
    GetAdminOrderDetailsUseCase,
    UpdateOrderDeliveryStatusUseCase,
    UpdateOrderPaymentUseCase,
    UpdateOrderStatusUseCase,
    GetOrderDayLimitUseCase,
    UpdateOrderDayLimitUseCase,
  ],
  exports: [ORDER_REPOSITORY_PORT, ORDER_SETTINGS_REPOSITORY_PORT],
})
export class OrdersModule {}
