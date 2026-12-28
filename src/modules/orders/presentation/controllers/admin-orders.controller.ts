import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import {
  ActorTypes,
  CurrentActor,
} from '../../../identity/infrastructure/decorators/auth.decorators';
import { ActorGuard } from '../../../identity/infrastructure/guards/actor.guard';
import { AuthGuard } from '../../../identity/infrastructure/guards/auth.guard';
import { GetAdminOrderDetailsUseCase } from '../../application/use-cases/get-admin-order-details.use-case';
import { GetOrderDayLimitUseCase } from '../../application/use-cases/get-order-day-limit.use-case';
import { ListAdminOrdersUseCase } from '../../application/use-cases/list-admin-orders.use-case';
import { UpdateOrderDayLimitUseCase } from '../../application/use-cases/update-order-day-limit.use-case';
import { UpdateOrderDeliveryStatusUseCase } from '../../application/use-cases/update-order-delivery-status.use-case';
import { UpdateOrderPaymentUseCase } from '../../application/use-cases/update-order-payment.use-case';
import { UpdateOrderStatusUseCase } from '../../application/use-cases/update-order-status.use-case';
import { ScheduledDeliveryDate } from '../../domain/value-objects/scheduled-delivery-date.vo';
import {
  AdminOrderQueryDto,
  UpdateOrderDayLimitDto,
  UpdateOrderDeliveryStatusDto,
  UpdateOrderPaymentDto,
  UpdateOrderStatusDto,
} from '../dto/orders.dto';

@ApiTags('Administração · Pedidos')
@ApiBearerAuth()
@UseGuards(AuthGuard, ActorGuard)
@ActorTypes('ADMIN')
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(
    private readonly listAdminOrdersUseCase: ListAdminOrdersUseCase,
    private readonly getAdminOrderDetailsUseCase: GetAdminOrderDetailsUseCase,
    private readonly updateOrderDeliveryStatusUseCase: UpdateOrderDeliveryStatusUseCase,
    private readonly updateOrderPaymentUseCase: UpdateOrderPaymentUseCase,
    private readonly updateOrderStatusUseCase: UpdateOrderStatusUseCase,
    private readonly getOrderDayLimitUseCase: GetOrderDayLimitUseCase,
    private readonly updateOrderDayLimitUseCase: UpdateOrderDayLimitUseCase,
  ) {}

  @Get('day-limit')
  @ApiOperation({
    summary: 'Get the configured daily order limit (default 5) (Admin only)',
  })
  public getDayLimit() {
    return this.getOrderDayLimitUseCase.execute();
  }

  @Patch('day-limit')
  @ApiOperation({
    summary: 'Update the maximum number of orders allowed per scheduled day (Admin only)',
  })
  public updateDayLimit(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: UpdateOrderDayLimitDto,
  ) {
    return this.updateOrderDayLimitUseCase.execute({
      dailyOrderLimit: dto.dailyOrderLimit,
      adminId: actor.sub,
    });
  }

  @Get()
  @ApiOperation({
    summary: 'List orders with delivery location, scheduled date, and delivery status (Admin only)',
  })
  public list(@Query() query: AdminOrderQueryDto) {
    return this.listAdminOrdersUseCase.execute(query.page, query.limit, {
      status: query.status,
      deliveryStatus: query.deliveryStatus,
      paymentStatus: query.paymentStatus,
      scheduledDeliveryDate: query.scheduledDeliveryDate
        ? ScheduledDeliveryDate.create(query.scheduledDeliveryDate).toDate()
        : undefined,
      scheduledFrom: query.scheduledFrom
        ? ScheduledDeliveryDate.create(query.scheduledFrom).toDate()
        : undefined,
      scheduledTo: query.scheduledTo
        ? ScheduledDeliveryDate.create(query.scheduledTo).toDate()
        : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get full order details and snapshots (Admin only)' })
  public getById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.getAdminOrderDetailsUseCase.execute(id);
  }

  @Patch(':id/delivery')
  @ApiOperation({
    summary: 'Update order delivery status (NOT_DELIVERED or DELIVERED) (Admin only)',
  })
  public updateDeliveryStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateOrderDeliveryStatusDto,
  ) {
    return this.updateOrderDeliveryStatusUseCase.execute({
      orderId: id,
      deliveryStatus: dto.deliveryStatus,
    });
  }

  @Patch(':id/payment')
  @ApiOperation({
    summary: 'Confirm or reject external payment record (Admin only)',
  })
  public updatePayment(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateOrderPaymentDto,
  ) {
    return this.updateOrderPaymentUseCase.execute({
      orderId: id,
      adminId: actor.sub,
      status: dto.status,
      externalReference: dto.externalReference,
      notes: dto.notes,
    });
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update order operational status (Admin only)' })
  public updateStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.updateOrderStatusUseCase.execute({
      orderId: id,
      status: dto.status,
    });
  }
}
