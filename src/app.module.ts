import { DropshippingModule } from './modules/dropshipping/dropshipping.module';
import { MediaModule } from './modules/media/infrastructure/media.module';
import { Module } from '@nestjs/common';
import { CartModule } from './modules/cart/infrastructure/cart.module';
import { CatalogModule } from './modules/catalog/infrastructure/catalog.module';
import { CustomersModule } from './modules/customers/infrastructure/customers.module';
import { IdentityModule } from './modules/identity/infrastructure/identity.module';
import { OrdersModule } from './modules/orders/infrastructure/orders.module';
import { SharedModule } from './shared/infrastructure/shared.module';

@Module({
  imports: [
    SharedModule,
    IdentityModule,
    CustomersModule,
    CatalogModule,
    MediaModule,
    DropshippingModule,
    CartModule,
    OrdersModule,
  ],
})
export class AppModule {}
