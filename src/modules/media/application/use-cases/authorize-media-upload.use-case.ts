import { Inject, Injectable } from '@nestjs/common';
import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import {
  APP_CONFIG_PORT,
  AppConfigPort,
} from '../../../../shared/application/ports/app-config.port';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import {
  ConflictDomainException,
  ForbiddenDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import {
  MediaUpload,
  MediaUploadPurpose,
} from '../../domain/entities/media-upload.entity';
import { assertActorCanManageProductMedia } from '../helpers/media-authorization.helper';
import {
  AuthorizeMediaUploadOutput,
  toMediaUploadOutput,
} from '../mappers/media-output.mapper';
import {
  MEDIA_CATALOG_ACCESS_PORT,
  MediaCatalogAccessPort,
} from '../ports/media-catalog-access.port';
import {
  MEDIA_STORAGE_PORT,
  MediaStoragePort,
} from '../ports/media-storage.port';
import {
  MEDIA_UPLOAD_REPOSITORY_PORT,
  MediaUploadRepositoryPort,
} from '../ports/media-upload-repository.port';

export interface AuthorizeMediaUploadInput {
  actor: AccessTokenClaims;
  purpose: MediaUploadPurpose;
  productId?: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  altText?: string;
  sortOrder?: number;
}

@Injectable()
export class AuthorizeMediaUploadUseCase {
  constructor(
    @Inject(MEDIA_UPLOAD_REPOSITORY_PORT)
    private readonly uploadRepository: MediaUploadRepositoryPort,
    @Inject(MEDIA_CATALOG_ACCESS_PORT)
    private readonly catalogAccess: MediaCatalogAccessPort,
    @Inject(MEDIA_STORAGE_PORT)
    private readonly storage: MediaStoragePort,
    @Inject(APP_CONFIG_PORT)
    private readonly config: AppConfigPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    input: AuthorizeMediaUploadInput,
  ): Promise<AuthorizeMediaUploadOutput> {
    let storeId: string | null = null;
    const productId = input.productId ?? null;

    if (input.purpose === MediaUploadPurpose.READY_GIFT_COVER) {
      if (input.actor.actorType !== 'ADMIN') {
        throw new ForbiddenDomainException(
          'Only administrators can upload ReadyGift cover images.',
          'MEDIA_FORBIDDEN',
        );
      }
      if (productId) {
        throw new ValidationDomainException(
          'productId must not be provided when purpose is READY_GIFT_COVER.',
          'MEDIA_PRODUCT_NOT_ALLOWED',
        );
      }
    } else if (input.purpose === MediaUploadPurpose.PRODUCT_IMAGE) {
      if (!productId) {
        throw new ValidationDomainException(
          'productId is required when purpose is PRODUCT_IMAGE.',
          'MEDIA_PRODUCT_REQUIRED',
        );
      }
      const product = await assertActorCanManageProductMedia(
        input.actor,
        productId,
        this.catalogAccess,
      );
      if (product.imageCount >= 4) {
        throw new ConflictDomainException('A product can have at most 4 images.', 'PRODUCT_IMAGE_LIMIT');
      }
      storeId = product.storeId;
    }

    const now = this.clock.now();
    const expiresAt = new Date(
      now.getTime() + this.config.mediaUploadTtlSeconds * 1000,
    );
    const uploadId = this.idGenerator.generate();

    // Validate domain rules before calling the storage provider signer.
    MediaUpload.createPending({
      id: uploadId,
      productId,
      storeId,
      purpose: input.purpose,
      requestedById: input.actor.sub,
      requestedByActorType: input.actor.actorType,
      provider: this.storage.providerName,
      storageKey: `pending:${uploadId}`,
      fileName: input.fileName,
      contentType: input.contentType,
      declaredSizeBytes: input.sizeBytes,
      maxSizeBytes: this.config.mediaUploadMaxBytes,
      altText: input.altText,
      sortOrder: input.sortOrder,
      expiresAt,
      now,
    });

    const auth = this.storage.createUploadAuthorization({
      uploadId,
      purpose: input.purpose,
      productId,
      fileName: input.fileName,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      now,
      expiresAt,
    });

    const upload = MediaUpload.createPending({
      id: uploadId,
      productId,
      storeId,
      purpose: input.purpose,
      requestedById: input.actor.sub,
      requestedByActorType: input.actor.actorType,
      provider: auth.provider,
      storageKey: auth.storageKey,
      fileName: input.fileName,
      contentType: input.contentType,
      declaredSizeBytes: input.sizeBytes,
      maxSizeBytes: this.config.mediaUploadMaxBytes,
      altText: input.altText,
      sortOrder: input.sortOrder,
      expiresAt: auth.expiresAt,
      now,
    });

    await this.uploadRepository.save(upload);

    return {
      ...toMediaUploadOutput(upload, now),
      upload: {
        method: auth.method,
        url: auth.url,
        fileFieldName: auth.fileFieldName,
        fields: auth.fields,
      },
    };
  }
}
