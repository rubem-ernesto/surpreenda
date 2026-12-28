import {
  MediaUpload,
  MediaUploadPurpose,
  MediaUploadStatus,
} from '../../domain/entities/media-upload.entity';

export interface MediaUploadAssetOutput {
  url: string;
  width: number | null;
  height: number | null;
  format: string | null;
}

export interface MediaUploadInstructionOutput {
  method: 'POST' | 'PUT';
  url: string;
  fileFieldName: string;
  fields: Record<string, string>;
}

export interface MediaUploadOutput {
  id: string;
  productId: string | null;
  storeId: string | null;
  purpose: MediaUploadPurpose;
  status: MediaUploadStatus;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  actualSizeBytes: number | null;
  altText: string | null;
  sortOrder: number;
  asset: MediaUploadAssetOutput | null;
  failureReason: string | null;
  expiresAt: string;
  isExpired: boolean;
  completedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthorizeMediaUploadOutput extends MediaUploadOutput {
  upload: MediaUploadInstructionOutput;
}

export interface DeleteMediaUploadOutput {
  id: string;
  status: MediaUploadStatus.DELETED;
  deletedAt: string;
}

export interface ProcessMediaWebhookOutput {
  received: true;
  processed: boolean;
  uploadId?: string;
  uploadIds?: string[];
  status?: MediaUploadStatus;
  reason?: string;
}

export function toMediaUploadOutput(
  upload: MediaUpload,
  now: Date,
): MediaUploadOutput {
  return {
    id: upload.id,
    productId: upload.productId,
    storeId: upload.storeId,
    purpose: upload.purpose,
    status: upload.status,
    fileName: upload.fileName,
    contentType: upload.contentType,
    sizeBytes: upload.declaredSizeBytes,
    actualSizeBytes: upload.actualSizeBytes,
    altText: upload.altText,
    sortOrder: upload.sortOrder,
    asset: upload.assetUrl
      ? {
          url: upload.assetUrl,
          width: upload.width,
          height: upload.height,
          format: upload.format,
        }
      : null,
    failureReason: upload.failureReason,
    expiresAt: upload.expiresAt.toISOString(),
    isExpired: upload.isExpiredAt(now),
    completedAt: upload.completedAt ? upload.completedAt.toISOString() : null,
    deletedAt: upload.deletedAt ? upload.deletedAt.toISOString() : null,
    createdAt: upload.createdAt.toISOString(),
    updatedAt: upload.updatedAt.toISOString(),
  };
}
