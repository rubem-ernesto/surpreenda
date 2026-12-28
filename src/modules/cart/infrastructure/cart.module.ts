import { Module } from '@nestjs/common';
import { CatalogModule } from '../../catalog/infrastructure/catalog.module';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { PrismaCartRepositoryAdapter } from '../adapters/prisma-cart-repository.adapter';
import { PrismaCustomGiftRepositoryAdapter } from '../adapters/prisma-custom-gift-repository.adapter';
import { CART_REPOSITORY_PORT } from '../application/ports/cart-repository.port';
import { CUSTOM_GIFT_REPOSITORY_PORT } from '../application/ports/custom-gift-repository.port';
import { AddProductToCartUseCase } from '../application/use-cases/add-product-to-cart.use-case';
import { AddReadyGiftToCartUseCase } from '../application/use-cases/add-ready-gift-to-cart.use-case';
import { ClearCartUseCase } from '../application/use-cases/clear-cart.use-case';
import { CreateCustomGiftAndAddToCartUseCase } from '../application/use-cases/create-custom-gift-and-add-to-cart.use-case';
import { GetCartUseCase } from '../application/use-cases/get-cart.use-case';
import { RemoveCartItemUseCase } from '../application/use-cases/remove-cart-item.use-case';
import { UpdateCartItemUseCase } from '../application/use-cases/update-cart-item.use-case';
import { UpdateCustomGiftInCartUseCase } from '../application/use-cases/update-custom-gift-in-cart.use-case';
import { CartController } from '../presentation/controllers/cart.controller';

@Module({
  imports: [IdentityModule, CatalogModule],
  controllers: [CartController],
  providers: [
    { provide: CART_REPOSITORY_PORT, useClass: PrismaCartRepositoryAdapter },
    {
      provide: CUSTOM_GIFT_REPOSITORY_PORT,
      useClass: PrismaCustomGiftRepositoryAdapter,
    },
    GetCartUseCase,
    AddProductToCartUseCase,
    AddReadyGiftToCartUseCase,
    CreateCustomGiftAndAddToCartUseCase,
    UpdateCartItemUseCase,
    UpdateCustomGiftInCartUseCase,
    RemoveCartItemUseCase,
    ClearCartUseCase,
  ],
  exports: [CART_REPOSITORY_PORT, CUSTOM_GIFT_REPOSITORY_PORT],
})
export class CartModule {}
