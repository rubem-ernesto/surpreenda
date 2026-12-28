import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginationQueryDto } from '../../../../shared/presentation/dto/pagination-query.dto';
import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import {
  ActorTypes,
  CurrentActor,
} from '../../../identity/infrastructure/decorators/auth.decorators';
import { ActorGuard } from '../../../identity/infrastructure/guards/actor.guard';
import { AuthGuard } from '../../../identity/infrastructure/guards/auth.guard';
import { CancelMyOrderUseCase } from '../../application/use-cases/cancel-my-order.use-case';
import { CreateOrderFromCartUseCase } from '../../application/use-cases/create-order-from-cart.use-case';
import { GetMyOrderDetailsUseCase } from '../../application/use-cases/get-my-order-details.use-case';
import { GetOrderAvailabilityUseCase } from '../../application/use-cases/get-order-availability.use-case';
import { ListMyOrdersUseCase } from '../../application/use-cases/list-my-orders.use-case';
import { CreateOrderDto, OrderAvailabilityQueryDto } from '../dto/orders.dto';

@ApiTags('Pedidos do cliente')
@Controller('orders')
export class CustomerOrdersController {
  constructor(
    private readonly createOrderFromCartUseCase: CreateOrderFromCartUseCase,
    private readonly listMyOrdersUseCase: ListMyOrdersUseCase,
    private readonly getMyOrderDetailsUseCase: GetMyOrderDetailsUseCase,
    private readonly cancelMyOrderUseCase: CancelMyOrderUseCase,
    private readonly getOrderAvailabilityUseCase: GetOrderAvailabilityUseCase,
  ) {}

  @Get('availability')
  @ApiOperation({
    summary: 'Check available order slots per scheduled delivery date',
  })
  public getAvailability(@Query() query: OrderAvailabilityQueryDto) {
    return this.getOrderAvailabilityUseCase.execute({
      date: query.date,
      from: query.from,
      to: query.to,
    });
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('USER')
  @ApiOperation({
    summary: 'Place an order from the authenticated customer cart with immutable snapshots',
  })
  public placeOrder(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: CreateOrderDto,
  ) {
    return this.createOrderFromCartUseCase.execute({
      userId: actor.sub,
      recipientId: dto.recipientId,
      scheduledDeliveryDate: dto.scheduledDeliveryDate,
      paymentMethodDescription: dto.paymentMethodDescription,
    });
  }

  @Get()
  @ApiBearerAuth()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('USER')
  @ApiOperation({ summary: 'List order history for the authenticated customer' })
  public listMyOrders(
    @CurrentActor() actor: AccessTokenClaims,
    @Query() query: PaginationQueryDto,
  ) {
    return this.listMyOrdersUseCase.execute(actor.sub, query.page, query.limit);
  }

  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('USER')
  @ApiOperation({ summary: 'Get details of a specific customer order' })
  public getMyOrder(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.getMyOrderDetailsUseCase.execute(actor.sub, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @UseGuards(AuthGuard, ActorGuard)
  @ActorTypes('USER')
  @ApiOperation({
    summary: 'Cancel a pending customer order (frees the scheduled delivery day slot)',
  })
  public cancelMyOrder(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.cancelMyOrderUseCase.execute(actor.sub, id);
  }
}
