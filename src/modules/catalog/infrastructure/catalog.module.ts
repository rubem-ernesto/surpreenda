import { PrismaStoreExistenceAdapter } from '../adapters/prisma-store-existence.adapter';
import { STORE_EXISTENCE_PORT } from '../application/ports/store-existence.port';
import { Module } from '@nestjs/common';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { PrismaCategoryRepositoryAdapter } from '../adapters/prisma-category-repository.adapter';
import { PrismaLetterTemplateRepositoryAdapter } from '../adapters/prisma-letter-template-repository.adapter';
import { PrismaProductRepositoryAdapter } from '../adapters/prisma-product-repository.adapter';
import { PrismaReadyGiftRepositoryAdapter } from '../adapters/prisma-ready-gift-repository.adapter';
import { CATEGORY_REPOSITORY_PORT } from '../application/ports/category-repository.port';
import { LETTER_TEMPLATE_REPOSITORY_PORT } from '../application/ports/letter-template-repository.port';
import { PRODUCT_REPOSITORY_PORT } from '../application/ports/product-repository.port';
import { READY_GIFT_REPOSITORY_PORT } from '../application/ports/ready-gift-repository.port';
import { ArchiveProductUseCase } from '../application/use-cases/archive-product.use-case';
import { ArchiveReadyGiftUseCase } from '../application/use-cases/archive-ready-gift.use-case';
import { CreateCategoryUseCase } from '../application/use-cases/create-category.use-case';
import { CreateLetterTemplateUseCase } from '../application/use-cases/create-letter-template.use-case';
import { CreateProductUseCase } from '../application/use-cases/create-product.use-case';
import { CreateReadyGiftUseCase } from '../application/use-cases/create-ready-gift.use-case';
import { DeactivateLetterTemplateUseCase } from '../application/use-cases/deactivate-letter-template.use-case';
import { GetCategoryUseCase } from '../application/use-cases/get-category.use-case';
import { GetLetterTemplateUseCase } from '../application/use-cases/get-letter-template.use-case';
import { GetProductUseCase } from '../application/use-cases/get-product.use-case';
import { GetReadyGiftUseCase } from '../application/use-cases/get-ready-gift.use-case';
import { ListCategoriesUseCase } from '../application/use-cases/list-categories.use-case';
import { ListLetterTemplatesUseCase } from '../application/use-cases/list-letter-templates.use-case';
import { ListProductsUseCase } from '../application/use-cases/list-products.use-case';
import { ListReadyGiftsUseCase } from '../application/use-cases/list-ready-gifts.use-case';
import { UpdateCategoryUseCase } from '../application/use-cases/update-category.use-case';
import { UpdateLetterTemplateUseCase } from '../application/use-cases/update-letter-template.use-case';
import { UpdateProductUseCase } from '../application/use-cases/update-product.use-case';
import { UpdateReadyGiftUseCase } from '../application/use-cases/update-ready-gift.use-case';
import { CreateCloudinaryUploadSignatureUseCase } from '../application/use-cases/create-cloudinary-upload-signature.use-case';
import { AdminCatalogController } from '../presentation/controllers/admin-catalog.controller';
import { StoreCatalogController } from '../presentation/controllers/store-catalog.controller';

@Module({
  imports: [IdentityModule],
  controllers: [AdminCatalogController, StoreCatalogController],
  providers: [
    { provide: STORE_EXISTENCE_PORT, useClass: PrismaStoreExistenceAdapter },
    { provide: CATEGORY_REPOSITORY_PORT, useClass: PrismaCategoryRepositoryAdapter },
    { provide: PRODUCT_REPOSITORY_PORT, useClass: PrismaProductRepositoryAdapter },
    { provide: READY_GIFT_REPOSITORY_PORT, useClass: PrismaReadyGiftRepositoryAdapter },
    {
      provide: LETTER_TEMPLATE_REPOSITORY_PORT,
      useClass: PrismaLetterTemplateRepositoryAdapter,
    },
    CreateCategoryUseCase,
    ListCategoriesUseCase,
    GetCategoryUseCase,
    UpdateCategoryUseCase,
    CreateProductUseCase,
    ListProductsUseCase,
    GetProductUseCase,
    UpdateProductUseCase,
    ArchiveProductUseCase,
    CreateReadyGiftUseCase,
    ListReadyGiftsUseCase,
    GetReadyGiftUseCase,
    UpdateReadyGiftUseCase,
    ArchiveReadyGiftUseCase,
    CreateLetterTemplateUseCase,
    ListLetterTemplatesUseCase,
    GetLetterTemplateUseCase,
    UpdateLetterTemplateUseCase,
    DeactivateLetterTemplateUseCase,
    CreateCloudinaryUploadSignatureUseCase,
  ],
  exports: [
    CreateProductUseCase, UpdateProductUseCase, ArchiveProductUseCase, ListProductsUseCase,
    CATEGORY_REPOSITORY_PORT,
    PRODUCT_REPOSITORY_PORT,
    READY_GIFT_REPOSITORY_PORT,
    LETTER_TEMPLATE_REPOSITORY_PORT,
  ],
})
export class CatalogModule {}
