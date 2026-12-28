import { MediaUploadPurpose } from '../../domain/entities/media-upload.entity';

export const MEDIA_STORAGE_PORT = Symbol('MEDIA_STORAGE_PORT');

export interface CreateUploadAuthorizationInput {
  uploadId: string;
  purpose: MediaUploadPurpose;
  productId: string | null;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  now: Date;
  expiresAt: Date;
}

export interface UploadAuthorizationResult {
  provider: string;
  storageKey: string;
  method: 'POST' | 'PUT';
  url: string;
  fileFieldName: string;
  fields: Record<string, string>;
  expiresAt: Date;
}

export interface VerifyWebhookInput {
  rawBody: string;
  headers: Record<string, string | string[] | undefined>;
  payload: unknown;
  now: Date;
}

export type NormalizedWebhookEvent =
  | {
      type: 'UPLOAD_COMPLETED';
      storageKey: string;
      eventKey: string;
      assetUrl: string;
      sizeBytes: number;
      width: number | null;
      height: number | null;
      format: string | null;
      resourceType?: string | null;
    }
  | {
      type: 'UPLOAD_FAILED';
      storageKey: string;
      eventKey: string;
      reason: string;
    }
  | {
      type: 'ASSET_DELETED';
      storageKeys: string[];
      eventKey: string;
    }
  | {
      type: 'IGNORED';
      eventKey: string;
      reason: string;
    };

export interface DeleteAssetResult {
  deleted: boolean;
  notFound: boolean;
}

export interface MediaStoragePort {
  readonly providerName: string;
  createUploadAuthorization(
    input: CreateUploadAuthorizationInput,
  ): UploadAuthorizationResult;
  verifyAndParseWebhook(input: VerifyWebhookInput): NormalizedWebhookEvent;
  deleteAsset(storageKey: string): Promise<DeleteAssetResult>;
}
