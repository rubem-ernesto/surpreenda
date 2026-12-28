import { ActorType } from '../../../identity/application/ports/token-service.port';
import { ValidationDomainException } from '../../../../shared/domain/exceptions/domain.exception';

export enum MediaUploadPurpose {
  PRODUCT_IMAGE = 'PRODUCT_IMAGE',
  READY_GIFT_COVER = 'READY_GIFT_COVER',
}

export enum MediaUploadStatus {
  PENDING = 'PENDING',
  READY = 'READY',
  FAILED = 'FAILED',
  DELETED = 'DELETED',
}

export const ALLOWED_MEDIA_CONTENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
] as const;

export const ALLOWED_MEDIA_FORMATS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'avif',
] as const;

export const CONTENT_TYPE_TO_EXTENSIONS: Record<
  (typeof ALLOWED_MEDIA_CONTENT_TYPES)[number],
  readonly string[]
> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'image/gif': ['gif'],
  'image/avif': ['avif'],
};

export function extractFileExtension(fileName: string): string | null {
  const lastDot = fileName.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === fileName.length - 1) {
    return null;
  }
  return fileName.slice(lastDot + 1).toLowerCase();
}

export interface MediaUploadProps {
  id: string;
  productId: string | null;
  storeId: string | null;
  purpose: MediaUploadPurpose;
  status: MediaUploadStatus;
  requestedById: string;
  requestedByActorType: ActorType;
  provider: string;
  storageKey: string;
  fileName: string;
  contentType: string;
  declaredSizeBytes: number;
  actualSizeBytes: number | null;
  assetUrl: string | null;
  width: number | null;
  height: number | null;
  format: string | null;
  altText: string | null;
  sortOrder: number;
  failureReason: string | null;
  expiresAt: Date;
  completedAt: Date | null;
  deletedAt: Date | null;
  lastWebhookEventKey: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function sanitizeFileName(raw: string): string {
  const trimmed = raw.trim().replaceAll('\\', '/');
  const base = trimmed.split('/').pop() ?? '';
  const cleaned = base.replace(/[^\w.\- ()]/g, '_').trim();
  return cleaned.slice(0, 255);
}

export class MediaUpload {
  private constructor(private readonly props: MediaUploadProps) {}

  public static createPending(params: {
    id: string;
    productId?: string | null;
    storeId?: string | null;
    purpose: MediaUploadPurpose;
    requestedById: string;
    requestedByActorType: ActorType;
    provider: string;
    storageKey: string;
    fileName: string;
    contentType: string;
    declaredSizeBytes: number;
    maxSizeBytes: number;
    altText?: string | null;
    sortOrder?: number;
    expiresAt: Date;
    now: Date;
  }): MediaUpload {
    const productId = params.productId ?? null;
    if (params.purpose === MediaUploadPurpose.PRODUCT_IMAGE && !productId) {
      throw new ValidationDomainException(
        'productId is required when purpose is PRODUCT_IMAGE.',
        'MEDIA_PRODUCT_REQUIRED',
      );
    }

    if (params.purpose === MediaUploadPurpose.READY_GIFT_COVER && productId) {
      throw new ValidationDomainException(
        'productId must not be provided when purpose is READY_GIFT_COVER.',
        'MEDIA_PRODUCT_NOT_ALLOWED',
      );
    }

    const fileName = sanitizeFileName(params.fileName);
    if (!fileName) {
      throw new ValidationDomainException(
        'A valid fileName is required.',
        'INVALID_MEDIA_FILE_NAME',
      );
    }

    const contentType = params.contentType.trim().toLowerCase();
    if (
      !ALLOWED_MEDIA_CONTENT_TYPES.includes(
        contentType as (typeof ALLOWED_MEDIA_CONTENT_TYPES)[number],
      )
    ) {
      throw new ValidationDomainException(
        `Unsupported contentType. Allowed values: ${ALLOWED_MEDIA_CONTENT_TYPES.join(', ')}.`,
        'INVALID_MEDIA_CONTENT_TYPE',
      );
    }

    const extension = extractFileExtension(fileName);
    if (
      !extension ||
      !ALLOWED_MEDIA_FORMATS.includes(
        extension as (typeof ALLOWED_MEDIA_FORMATS)[number],
      )
    ) {
      throw new ValidationDomainException(
        `Only image file extensions are allowed: ${ALLOWED_MEDIA_FORMATS.map((ext) => `.${ext}`).join(', ')}.`,
        'INVALID_MEDIA_FILE_EXTENSION',
      );
    }

    const matchingExtensions =
      CONTENT_TYPE_TO_EXTENSIONS[
        contentType as (typeof ALLOWED_MEDIA_CONTENT_TYPES)[number]
      ];
    if (!matchingExtensions.includes(extension)) {
      throw new ValidationDomainException(
        `File extension ".${extension}" does not match contentType "${contentType}".`,
        'MEDIA_EXTENSION_CONTENT_TYPE_MISMATCH',
      );
    }

    if (
      !Number.isInteger(params.declaredSizeBytes) ||
      params.declaredSizeBytes <= 0
    ) {
      throw new ValidationDomainException(
        'sizeBytes must be a positive integer.',
        'INVALID_MEDIA_SIZE',
      );
    }

    if (params.declaredSizeBytes > params.maxSizeBytes) {
      throw new ValidationDomainException(
        `File exceeds maximum allowed size of ${params.maxSizeBytes} bytes.`,
        'MEDIA_FILE_TOO_LARGE',
      );
    }

    const sortOrder = params.sortOrder ?? 0;
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      throw new ValidationDomainException(
        'sortOrder must be a non-negative integer.',
        'INVALID_MEDIA_SORT_ORDER',
      );
    }

    const storageKey = params.storageKey.trim();
    if (!storageKey) {
      throw new ValidationDomainException(
        'Storage key cannot be empty.',
        'INVALID_STORAGE_KEY',
      );
    }

    const altText = params.altText?.trim() || null;
    if (altText && altText.length > 200) {
      throw new ValidationDomainException(
        'altText must be at most 200 characters.',
        'INVALID_MEDIA_ALT_TEXT',
      );
    }

    return new MediaUpload({
      id: params.id,
      productId,
      storeId: params.storeId ?? null,
      purpose: params.purpose,
      status: MediaUploadStatus.PENDING,
      requestedById: params.requestedById,
      requestedByActorType: params.requestedByActorType,
      provider: params.provider.trim().toLowerCase(),
      storageKey,
      fileName,
      contentType,
      declaredSizeBytes: params.declaredSizeBytes,
      actualSizeBytes: null,
      assetUrl: null,
      width: null,
      height: null,
      format: null,
      altText,
      sortOrder,
      failureReason: null,
      expiresAt: params.expiresAt,
      completedAt: null,
      deletedAt: null,
      lastWebhookEventKey: null,
      createdAt: params.now,
      updatedAt: params.now,
    });
  }

  public static rehydrate(props: MediaUploadProps): MediaUpload {
    return new MediaUpload(props);
  }

  public markReady(params: {
    assetUrl: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    format: string | null;
    eventKey?: string | null;
    now: Date;
  }): boolean {
    if (this.props.status === MediaUploadStatus.DELETED) {
      return false;
    }

    if (
      this.props.status === MediaUploadStatus.READY &&
      params.eventKey &&
      this.props.lastWebhookEventKey === params.eventKey
    ) {
      return false;
    }

    if (this.props.status === MediaUploadStatus.READY) {
      return false;
    }

    const assetUrl = params.assetUrl.trim();
    if (!assetUrl.startsWith('https://')) {
      throw new ValidationDomainException(
        'Asset URL must use HTTPS.',
        'INVALID_MEDIA_ASSET_URL',
      );
    }

    this.props.status = MediaUploadStatus.READY;
    this.props.assetUrl = assetUrl;
    this.props.actualSizeBytes = params.sizeBytes;
    this.props.width = params.width;
    this.props.height = params.height;
    this.props.format = params.format ? params.format.toLowerCase() : null;
    this.props.failureReason = null;
    this.props.completedAt = params.now;
    this.props.lastWebhookEventKey = params.eventKey ?? null;
    this.props.updatedAt = params.now;
    return true;
  }

  public markFailed(params: {
    reason: string;
    eventKey?: string | null;
    now: Date;
  }): boolean {
    if (
      this.props.status === MediaUploadStatus.DELETED ||
      this.props.status === MediaUploadStatus.READY
    ) {
      return false;
    }

    if (
      this.props.status === MediaUploadStatus.FAILED &&
      params.eventKey &&
      this.props.lastWebhookEventKey === params.eventKey
    ) {
      return false;
    }

    this.props.status = MediaUploadStatus.FAILED;
    this.props.failureReason = params.reason.trim().slice(0, 500) || 'Upload failed.';
    this.props.lastWebhookEventKey = params.eventKey ?? null;
    this.props.updatedAt = params.now;
    return true;
  }

  public markDeleted(params: {
    eventKey?: string | null;
    now: Date;
  }): boolean {
    if (this.props.status === MediaUploadStatus.DELETED) {
      return false;
    }

    this.props.status = MediaUploadStatus.DELETED;
    this.props.deletedAt = params.now;
    if (params.eventKey !== undefined) {
      this.props.lastWebhookEventKey = params.eventKey;
    }
    this.props.updatedAt = params.now;
    return true;
  }

  public isExpiredAt(now: Date): boolean {
    return (
      this.props.status === MediaUploadStatus.PENDING &&
      this.props.expiresAt.getTime() <= now.getTime()
    );
  }

  public get id(): string { return this.props.id; }
  public get productId(): string | null { return this.props.productId; }
  public get storeId(): string | null { return this.props.storeId; }
  public get purpose(): MediaUploadPurpose { return this.props.purpose; }
  public get status(): MediaUploadStatus { return this.props.status; }
  public get requestedById(): string { return this.props.requestedById; }
  public get requestedByActorType(): ActorType { return this.props.requestedByActorType; }
  public get provider(): string { return this.props.provider; }
  public get storageKey(): string { return this.props.storageKey; }
  public get fileName(): string { return this.props.fileName; }
  public get contentType(): string { return this.props.contentType; }
  public get declaredSizeBytes(): number { return this.props.declaredSizeBytes; }
  public get actualSizeBytes(): number | null { return this.props.actualSizeBytes; }
  public get assetUrl(): string | null { return this.props.assetUrl; }
  public get width(): number | null { return this.props.width; }
  public get height(): number | null { return this.props.height; }
  public get format(): string | null { return this.props.format; }
  public get altText(): string | null { return this.props.altText; }
  public get sortOrder(): number { return this.props.sortOrder; }
  public get failureReason(): string | null { return this.props.failureReason; }
  public get expiresAt(): Date { return this.props.expiresAt; }
  public get completedAt(): Date | null { return this.props.completedAt; }
  public get deletedAt(): Date | null { return this.props.deletedAt; }
  public get lastWebhookEventKey(): string | null { return this.props.lastWebhookEventKey; }
  public get createdAt(): Date { return this.props.createdAt; }
  public get updatedAt(): Date { return this.props.updatedAt; }
}
