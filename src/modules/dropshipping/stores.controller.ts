import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, OmitType, PartialType } from '@nestjs/swagger';
import { AccessTokenClaims } from '../identity/application/ports/token-service.port';
import { ActorTypes, CurrentActor } from '../identity/infrastructure/decorators/auth.decorators';
import { ActorGuard } from '../identity/infrastructure/guards/actor.guard';
import { AuthGuard } from '../identity/infrastructure/guards/auth.guard';
import { CreateProductDto, UpdateProductDto } from '../catalog/presentation/dto/catalog.dto';
import { CreateProductUseCase } from '../catalog/application/use-cases/create-product.use-case';
import { UpdateProductUseCase } from '../catalog/application/use-cases/update-product.use-case';
import { PaginationQueryDto } from '../../shared/presentation/dto/pagination-query.dto';
import { DropshippingService } from './dropshipping.service';
import { AdminCreateStoreDto, CreateStoreDto, FulfillmentQueryDto, SupplierOfferDto, UpdateFulfillmentDto, UpdateStoreDto, TransferProductDto } from './dropshipping.dto';

class StoreProductDto extends OmitType(CreateProductDto, ['storeId'] as const) {}
class StoreProductUpdateDto extends PartialType(StoreProductDto) {}

@ApiTags('Lojas')
@Controller('stores')
export class PublicStoresController {
  constructor(private readonly stores: DropshippingService) {}
  @Get()
  list(@Query() query: PaginationQueryDto) { return this.stores.publicStores(query.page, query.limit); }
  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) { return this.stores.publicStore(id); }
  @Get(':id/products/:productId/shipping')
  async shipping(@Param('id', ParseUUIDPipe) id: string, @Param('productId', ParseUUIDPipe) productId: string) {
    await this.stores.assertProductStore(id, productId);
    return this.stores.shippingEstimate(productId);
  }
}

@ApiTags('Minhas lojas')
@ApiBearerAuth()
@UseGuards(AuthGuard, ActorGuard)
@ActorTypes('USER')
@Controller('me/stores')
export class MyStoresController {
  constructor(private readonly stores: DropshippingService,
    private readonly createProduct: CreateProductUseCase,
    private readonly updateProduct: UpdateProductUseCase) {}

  @Post()
  create(@CurrentActor() actor: AccessTokenClaims, @Body() dto: CreateStoreDto) {
    return this.stores.createStore(dto, actor.sub);
  }

  @Get()
  list(@CurrentActor() actor: AccessTokenClaims) { return this.stores.myStores(actor.sub); }

  @Get(':id/products')
  async products(@CurrentActor() actor: AccessTokenClaims, @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PaginationQueryDto) {
    await this.stores.assertOwner(actor.sub, id);
    return this.stores.storeProducts(id, query.page, query.limit);
  }

  @Post(':id/products')
  async addProduct(@CurrentActor() actor: AccessTokenClaims, @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StoreProductDto) {
    await this.stores.assertOwner(actor.sub, id);
    return this.createProduct.execute({ ...dto, storeId: id });
  }

  @Put(':id/products/:productId/offer')
  async offer(@CurrentActor() actor: AccessTokenClaims, @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string, @Body() dto: SupplierOfferDto) {
    await this.stores.assertOwner(actor.sub, id);
    return this.stores.setOffer(id, productId, dto);
  }

  @Get(':id/fulfillments')
  async fulfillments(@CurrentActor() actor: AccessTokenClaims, @Param('id', ParseUUIDPipe) id: string,
    @Query() query: FulfillmentQueryDto) {
    await this.stores.assertOwner(actor.sub, id);
    return this.stores.listFulfillments(query.status, id);
  }

  @Patch(':id/fulfillments/:fulfillmentId')
  async updateFulfillment(@CurrentActor() actor: AccessTokenClaims, @Param('id', ParseUUIDPipe) id: string,
    @Param('fulfillmentId', ParseUUIDPipe) fulfillmentId: string, @Body() dto: UpdateFulfillmentDto) {
    await this.stores.assertOwner(actor.sub, id);
    await this.stores.assertFulfillmentStore(id, fulfillmentId);
    return this.stores.updateFulfillment(fulfillmentId, dto);
  }

  @Patch(':id/products/:productId')
  async editProduct(@CurrentActor() actor: AccessTokenClaims, @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string, @Body() dto: StoreProductUpdateDto) {
    await this.stores.assertOwner(actor.sub, id);
    await this.stores.assertProductStore(id, productId);
    return this.updateProduct.execute({ id: productId, ...dto });
  }
}

@ApiTags('Administração · Lojas e expedições')
@ApiBearerAuth()
@UseGuards(AuthGuard, ActorGuard)
@ActorTypes('ADMIN')
@Controller('admin')
export class AdminStoresController {
  constructor(private readonly stores: DropshippingService) {}
  @Post('stores')
  create(@Body() dto: AdminCreateStoreDto) {
    return this.stores.createStore(dto, dto.ownerUserId, true);
  }
  @Get('stores')
  list() { return this.stores.listStores(); }
  @Patch('stores/:id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStoreDto) {
    return this.stores.updateStore(id, dto);
  }
  @Patch('products/:productId/store')
  transfer(@Param('productId', ParseUUIDPipe) productId: string, @Body() dto: TransferProductDto) {
    return this.stores.transferProduct(productId, dto.storeId);
  }
  @Post('stores/:id/products/:productId/offer')
  offer(@Param('id', ParseUUIDPipe) id: string, @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: SupplierOfferDto) { return this.stores.setOffer(id, productId, dto); }
  @Get('products/:productId/offer')
  getOffer(@Param('productId', ParseUUIDPipe) productId: string) { return this.stores.getOffer(productId); }
  @Post('orders/:id/fulfillments/prepare')
  prepare(@Param('id', ParseUUIDPipe) id: string) { return this.stores.prepare(id); }
  @Get('fulfillments')
  fulfillments(@Query() query: FulfillmentQueryDto) { return this.stores.listFulfillments(query.status); }
  @Patch('fulfillments/:id')
  updateFulfillment(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFulfillmentDto) {
    return this.stores.updateFulfillment(id, dto);
  }
}

@ApiTags('Rastreamento')
@ApiBearerAuth()
@UseGuards(AuthGuard, ActorGuard)
@ActorTypes('USER')
@Controller('orders')
export class TrackingController {
  constructor(private readonly stores: DropshippingService) {}
  @Get(':id/tracking')
  tracking(@CurrentActor() actor: AccessTokenClaims, @Param('id', ParseUUIDPipe) id: string) {
    return this.stores.customerTracking(actor.sub, id);
  }
}
