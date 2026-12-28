import {
  PaginatedResult,
  PaginationParams,
} from '../../../../shared/application/pagination/pagination';
import {
  MediaUpload,
  MediaUploadStatus,
} from '../../domain/entities/media-upload.entity';

export const MEDIA_UPLOAD_REPOSITORY_PORT = Symbol('MEDIA_UPLOAD_REPOSITORY_PORT');

export interface ProductMediaUploadFilters {
  status?: MediaUploadStatus;
  includeDeleted?: boolean;
}

export interface MediaUploadRepositoryPort {
  save(upload: MediaUpload): Promise<void>;
  findById(id: string): Promise<MediaUpload | null>;
  findByStorageKey(storageKey: string): Promise<MediaUpload | null>;
  findByProductId(
    productId: string,
    pagination: PaginationParams,
    filters?: ProductMediaUploadFilters,
  ): Promise<PaginatedResult<MediaUpload>>;
}
