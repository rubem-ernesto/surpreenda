import { Inject, Injectable } from '@nestjs/common';
import { AccessTokenClaims } from '../../../identity/application/ports/token-service.port';
import {
  normalizePagination,
  PaginatedResult,
} from '../../../../shared/application/pagination/pagination';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import { MediaUploadStatus } from '../../domain/entities/media-upload.entity';
import { assertActorCanManageProductMedia } from '../helpers/media-authorization.helper';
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

export interface ListProductMediaUploadsInput {
  actor: AccessTokenClaims;
  productId: string;
  page?: number;
  limit?: number;
  status?: MediaUploadStatus;
  includeDeleted?: boolean;
}

@Injectable()
export class ListProductMediaUploadsUseCase {
  constructor(
    @Inject(MEDIA_UPLOAD_REPOSITORY_PORT)
    private readonly uploadRepository: MediaUploadRepositoryPort,
    @Inject(MEDIA_CATALOG_ACCESS_PORT)
    private readonly catalogAccess: MediaCatalogAccessPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    input: ListProductMediaUploadsInput,
  ): Promise<PaginatedResult<MediaUploadOutput>> {
    await assertActorCanManageProductMedia(
      input.actor,
      input.productId,
      this.catalogAccess,
    );

    const pagination = normalizePagination(input.page, input.limit);
    const result = await this.uploadRepository.findByProductId(
      input.productId,
      pagination,
      {
        status: input.status,
        includeDeleted:
          input.includeDeleted || input.status === MediaUploadStatus.DELETED,
      },
    );
    const now = this.clock.now();

    return {
      ...result,
      items: result.items.map((item) => toMediaUploadOutput(item, now)),
    };
  }
}
