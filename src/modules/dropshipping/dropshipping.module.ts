import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/infrastructure/catalog.module';
import { IdentityModule } from '../identity/infrastructure/identity.module';
import { DropshippingService } from './dropshipping.service';
import { AdminStoresController, MyStoresController, PublicStoresController, TrackingController } from './stores.controller';

@Module({
  imports: [CatalogModule, IdentityModule],
  controllers: [AdminStoresController, MyStoresController, PublicStoresController, TrackingController],
  providers: [DropshippingService],
})
export class DropshippingModule {}
