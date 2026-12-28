import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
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
import { AddProductToCartUseCase } from '../../application/use-cases/add-product-to-cart.use-case';
import { AddReadyGiftToCartUseCase } from '../../application/use-cases/add-ready-gift-to-cart.use-case';
import { ClearCartUseCase } from '../../application/use-cases/clear-cart.use-case';
import { CreateCustomGiftAndAddToCartUseCase } from '../../application/use-cases/create-custom-gift-and-add-to-cart.use-case';
import { GetCartUseCase } from '../../application/use-cases/get-cart.use-case';
import { RemoveCartItemUseCase } from '../../application/use-cases/remove-cart-item.use-case';
import { UpdateCartItemUseCase } from '../../application/use-cases/update-cart-item.use-case';
import { UpdateCustomGiftInCartUseCase } from '../../application/use-cases/update-custom-gift-in-cart.use-case';
import {
  AddProductToCartDto,
  AddReadyGiftToCartDto,
  CreateCustomGiftAndAddToCartDto,
  UpdateCartItemDto,
  UpdateCustomGiftInCartDto,
} from '../dto/cart.dto';

@ApiTags('Carrinho')
@ApiBearerAuth()
@UseGuards(AuthGuard, ActorGuard)
@ActorTypes('USER')
@Controller('cart')
export class CartController {
  constructor(
    private readonly getCartUseCase: GetCartUseCase,
    private readonly addProductToCartUseCase: AddProductToCartUseCase,
    private readonly addReadyGiftToCartUseCase: AddReadyGiftToCartUseCase,
    private readonly createCustomGiftAndAddToCartUseCase: CreateCustomGiftAndAddToCartUseCase,
    private readonly updateCartItemUseCase: UpdateCartItemUseCase,
    private readonly updateCustomGiftInCartUseCase: UpdateCustomGiftInCartUseCase,
    private readonly removeCartItemUseCase: RemoveCartItemUseCase,
    private readonly clearCartUseCase: ClearCartUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Get authenticated customer persistent cart with server-computed prices',
  })
  public getCart(@CurrentActor() actor: AccessTokenClaims) {
    return this.getCartUseCase.execute(actor.sub);
  }

  @Post('items/product')
  @ApiOperation({ summary: 'Add a product to the cart' })
  public addProduct(@CurrentActor() actor: AccessTokenClaims, @Body() dto: AddProductToCartDto) {
    return this.addProductToCartUseCase.execute({ userId: actor.sub, ...dto });
  }

  @Post('items/ready-gift')
  @ApiOperation({ summary: 'Add a published ReadyGift to the customer cart' })
  public addReadyGift(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: AddReadyGiftToCartDto,
  ) {
    return this.addReadyGiftToCartUseCase.execute({
      userId: actor.sub,
      readyGiftId: dto.readyGiftId,
      quantity: dto.quantity,
      letterTemplateId: dto.letterTemplateId,
      customMessage: dto.customMessage,
    });
  }

  @Post('items/custom-gift')
  @ApiOperation({
    summary: 'Create a personalized CustomGift composition and add it to the cart',
  })
  public addCustomGift(
    @CurrentActor() actor: AccessTokenClaims,
    @Body() dto: CreateCustomGiftAndAddToCartDto,
  ) {
    return this.createCustomGiftAndAddToCartUseCase.execute({
      userId: actor.sub,
      name: dto.name,
      items: dto.items,
      quantity: dto.quantity,
      letterTemplateId: dto.letterTemplateId,
      customMessage: dto.customMessage,
    });
  }

  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update cart item quantity or letter/dedication' })
  public updateCartItem(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.updateCartItemUseCase.execute({
      userId: actor.sub,
      itemId,
      quantity: dto.quantity,
      letterTemplateId: dto.letterTemplateId,
      customMessage: dto.customMessage,
    });
  }

  @Put('items/:itemId/custom-gift')
  @ApiOperation({ summary: 'Update CustomGift products/quantities inside a cart item' })
  public updateCustomGift(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @Body() dto: UpdateCustomGiftInCartDto,
  ) {
    return this.updateCustomGiftInCartUseCase.execute({
      userId: actor.sub,
      itemId,
      name: dto.name,
      items: dto.items,
    });
  }

  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove an item from the customer cart' })
  public removeItem(
    @CurrentActor() actor: AccessTokenClaims,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
  ) {
    return this.removeCartItemUseCase.execute(actor.sub, itemId);
  }

  @Delete()
  @ApiOperation({ summary: 'Clear all items from the customer cart' })
  public clearCart(@CurrentActor() actor: AccessTokenClaims) {
    return this.clearCartUseCase.execute(actor.sub);
  }
}
