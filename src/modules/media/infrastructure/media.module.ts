import { Module } from '@nestjs/common';
import { IdentityModule } from '../../identity/infrastructure/identity.module';
import { CloudinaryMediaStorageAdapter } from '../adapters/cloudinary-media-storage.adapter';
import { PrismaMediaCatalogAccessAdapter } from '../adapters/prisma-media-catalog-access.adapter';
import { PrismaMediaUploadRepositoryAdapter } from '../adapters/prisma-media-upload-repository.adapter';
import { MEDIA_CATALOG_ACCESS_PORT } from '../application/ports/media-catalog-access.port';
import { MEDIA_STORAGE_PORT } from '../application/ports/media-storage.port';
import { MEDIA_UPLOAD_REPOSITORY_PORT } from '../application/ports/media-upload-repository.port';
import { AuthorizeMediaUploadUseCase } from '../application/use-cases/authorize-media-upload.use-case';
import { DeleteMediaUploadUseCase } from '../application/use-cases/delete-media-upload.use-case';
import { GetMediaUploadUseCase } from '../application/use-cases/get-media-upload.use-case';
import { ListProductMediaUploadsUseCase } from '../application/use-cases/list-product-media-uploads.use-case';
import { ProcessMediaWebhookUseCase } from '../application/use-cases/process-media-webhook.use-case';
import {
  MediaUploadsController,
  ProductMediaUploadsController,
} from '../presentation/controllers/media-uploads.controller';

@Module({
  imports: [IdentityModule],
  controllers: [MediaUploadsController, ProductMediaUploadsController],
  providers: [
    {
      provide: MEDIA_UPLOAD_REPOSITORY_PORT,
      useClass: PrismaMediaUploadRepositoryAdapter,
    },
    {
      provide: MEDIA_CATALOG_ACCESS_PORT,
      useClass: PrismaMediaCatalogAccessAdapter,
    },
    {
      provide: MEDIA_STORAGE_PORT,
      useClass: CloudinaryMediaStorageAdapter,
    },
    AuthorizeMediaUploadUseCase,
    ListProductMediaUploadsUseCase,
    GetMediaUploadUseCase,
    ProcessMediaWebhookUseCase,
    DeleteMediaUploadUseCase,
  ],
  exports: [
    MEDIA_UPLOAD_REPOSITORY_PORT,
    MEDIA_STORAGE_PORT,
  ],
})
export class MediaModule {}
