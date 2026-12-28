import { Inject, Injectable } from '@nestjs/common';
import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import {
  ConflictDomainException,
  EntityNotFoundDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { MediaUploadStatus } from '../../domain/entities/media-upload.entity';
import { assertActorCanAccessUpload } from '../helpers/media-authorization.helper';
import { DeleteMediaUploadOutput } from '../mappers/media-output.mapper';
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

@Injectable()
export class DeleteMediaUploadUseCase {
  constructor(
    @Inject(MEDIA_UPLOAD_REPOSITORY_PORT)
    private readonly uploadRepository: MediaUploadRepositoryPort,
    @Inject(MEDIA_CATALOG_ACCESS_PORT)
    private readonly catalogAccess: MediaCatalogAccessPort,
    @Inject(MEDIA_STORAGE_PORT)
    private readonly storage: MediaStoragePort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    actor: AccessTokenClaims,
    uploadId: string,
  ): Promise<DeleteMediaUploadOutput> {
    const upload = await this.uploadRepository.findById(uploadId);
    if (!upload) {
      throw new EntityNotFoundDomainException('MediaUpload', uploadId);
    }

    await assertActorCanAccessUpload(actor, upload, this.catalogAccess);

    if (upload.status === MediaUploadStatus.DELETED) {
      throw new ConflictDomainException(
        'This media upload has already been deleted.',
        'MEDIA_ALREADY_DELETED',
      );
    }

    const activeReadyGiftRefs =
      await this.catalogAccess.countActiveReadyGiftsReferencingMedia({
        storageKey: upload.storageKey,
        assetUrl: upload.assetUrl,
      });

    if (activeReadyGiftRefs > 0) {
      throw new ConflictDomainException(
        'Cannot delete media file because it is used as cover image by an active ReadyGift.',
        'MEDIA_IN_USE_BY_READY_GIFT',
      );
    }

    if (upload.productId) {
      await this.catalogAccess.assertCanRemoveProductImage({
        productId: upload.productId, storageKey: upload.storageKey, assetUrl: upload.assetUrl,
      });
    }

    await this.storage.deleteAsset(upload.storageKey);

    const now = this.clock.now();
    await this.transactionManager.run(async () => {
      const current = await this.uploadRepository.findById(uploadId);
      if (!current) {
        throw new EntityNotFoundDomainException('MediaUpload', uploadId);
      }

      if (current.status === MediaUploadStatus.DELETED) {
        throw new ConflictDomainException(
          'This media upload has already been deleted.',
          'MEDIA_ALREADY_DELETED',
        );
      }

      const refsInsideTx =
        await this.catalogAccess.countActiveReadyGiftsReferencingMedia({
          storageKey: current.storageKey,
          assetUrl: current.assetUrl,
        });
      if (refsInsideTx > 0) {
        throw new ConflictDomainException(
          'Cannot delete media file because it is used as cover image by an active ReadyGift.',
          'MEDIA_IN_USE_BY_READY_GIFT',
        );
      }

      current.markDeleted({ now });
      await this.uploadRepository.save(current);

      if (current.productId) {
        await this.catalogAccess.removeProductImage({
          productId: current.productId,
          storageKey: current.storageKey,
          assetUrl: current.assetUrl,
        });
      }
    });

    return {
      id: upload.id,
      status: MediaUploadStatus.DELETED,
      deletedAt: now.toISOString(),
    };
  }
}
