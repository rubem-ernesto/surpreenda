import { Inject, Injectable } from '@nestjs/common';
import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import { EntityNotFoundDomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { assertActorCanAccessUpload } from '../helpers/media-authorization.helper';
import {
  MediaUploadOutput,
  toMediaUploadOutput,
} from '../mappers/media-output.mapper';
import {
  MEDIA_CATALOG_ACCESS_PORT,
  MediaCatalogAccessPort,
} from '../ports/media-catalog-access.port';
import {
  MEDIA_UPLOAD_REPOSITORY_PORT,
  MediaUploadRepositoryPort,
} from '../ports/media-upload-repository.port';

@Injectable()
export class GetMediaUploadUseCase {
  constructor(
    @Inject(MEDIA_UPLOAD_REPOSITORY_PORT)
    private readonly uploadRepository: MediaUploadRepositoryPort,
    @Inject(MEDIA_CATALOG_ACCESS_PORT)
    private readonly catalogAccess: MediaCatalogAccessPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    actor: AccessTokenClaims,
    uploadId: string,
  ): Promise<MediaUploadOutput> {
    const upload = await this.uploadRepository.findById(uploadId);
    if (!upload) {
      throw new EntityNotFoundDomainException('MediaUpload', uploadId);
    }

    await assertActorCanAccessUpload(actor, upload, this.catalogAccess);
    return toMediaUploadOutput(upload, this.clock.now());
  }
}
