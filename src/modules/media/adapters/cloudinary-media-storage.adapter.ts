import { createHash, timingSafeEqual } from 'node:crypto';
import {
  BadGatewayException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  APP_CONFIG_PORT,
  AppConfigPort,
} from '../../../shared/application/ports/app-config.port';
import {
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../../shared/domain/exceptions/domain.exception';
import {
  CreateUploadAuthorizationInput,
  DeleteAssetResult,
  MediaStoragePort,
  NormalizedWebhookEvent,
  UploadAuthorizationResult,
  VerifyWebhookInput,
} from '../application/ports/media-storage.port';
import {
  ALLOWED_MEDIA_FORMATS,
  MediaUploadPurpose,
} from '../domain/entities/media-upload.entity';

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

@Injectable()
export class CloudinaryMediaStorageAdapter implements MediaStoragePort {
  public readonly providerName = 'cloudinary';

  constructor(
    @Inject(APP_CONFIG_PORT)
    private readonly config: AppConfigPort,
  ) {}

  public createUploadAuthorization(
    input: CreateUploadAuthorizationInput,
  ): UploadAuthorizationResult {
    const { cloudName, apiKey, apiSecret } = this.requireConfig();

    const timestamp = Math.floor(input.now.getTime() / 1000);
    const folder =
      input.purpose === MediaUploadPurpose.PRODUCT_IMAGE && input.productId
        ? `surpreenda/products/${input.productId}`
        : 'surpreenda/ready-gifts';
    const storageKey = `${folder}/${input.uploadId}`;

    const signedParams: Record<string, string> = {
      allowed_formats: ALLOWED_MEDIA_FORMATS.join(','),
      folder,
      overwrite: 'false',
      public_id: input.uploadId,
      timestamp: String(timestamp),
    };

    if (this.config.mediaWebhookUrl) {
      signedParams.notification_url = this.config.mediaWebhookUrl;
    }

    const signature = this.signParams(signedParams, apiSecret);

    return {
      provider: this.providerName,
      storageKey,
      method: 'POST',
      url: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      fileFieldName: 'file',
      fields: {
        api_key: apiKey,
        ...signedParams,
        signature,
      },
      expiresAt: input.expiresAt,
    };
  }

  public verifyAndParseWebhook(
    input: VerifyWebhookInput,
  ): NormalizedWebhookEvent {
    const { apiSecret } = this.requireConfig();

    const signature = this.getHeader(input.headers, 'x-cld-signature');
    const timestampHeader = this.getHeader(input.headers, 'x-cld-timestamp');

    if (!signature || !timestampHeader) {
      throw new UnauthorizedDomainException(
        'Missing webhook signature headers.',
        'MISSING_WEBHOOK_SIGNATURE',
      );
    }

    if (!/^\d+$/.test(timestampHeader)) {
      throw new UnauthorizedDomainException(
        'Invalid webhook timestamp header.',
        'INVALID_WEBHOOK_TIMESTAMP',
      );
    }

    const webhookTimestamp = Number(timestampHeader);
    const nowSeconds = Math.floor(input.now.getTime() / 1000);
    if (
      Math.abs(nowSeconds - webhookTimestamp) >
      this.config.mediaWebhookToleranceSeconds
    ) {
      throw new UnauthorizedDomainException(
        'Webhook timestamp is outside the allowed tolerance window.',
        'STALE_WEBHOOK_TIMESTAMP',
      );
    }

    const normalizedSignature = signature.toLowerCase();
    const algorithm =
      normalizedSignature.length === 64
        ? 'sha256'
        : normalizedSignature.length === 40
          ? 'sha1'
          : null;

    if (!algorithm) {
      throw new UnauthorizedDomainException(
        'Invalid webhook signature.',
        'INVALID_WEBHOOK_SIGNATURE',
      );
    }

    const expectedSignature = createHash(algorithm)
      .update(`${input.rawBody}${timestampHeader}${apiSecret}`)
      .digest('hex');

    if (!this.safeEqualHex(normalizedSignature, expectedSignature)) {
      throw new UnauthorizedDomainException(
        'Invalid webhook signature.',
        'INVALID_WEBHOOK_SIGNATURE',
      );
    }

    if (!input.payload || typeof input.payload !== 'object' || Array.isArray(input.payload)) {
      throw new ValidationDomainException(
        'Webhook payload must be a JSON object.',
        'INVALID_WEBHOOK_PAYLOAD',
      );
    }

    const body = input.payload as Record<string, unknown>;
    const eventKey = createHash('sha256')
      .update(`${timestampHeader}:${input.rawBody}`)
      .digest('hex');
    const notificationType =
      typeof body.notification_type === 'string'
        ? body.notification_type.trim().toLowerCase()
        : undefined;

    if (notificationType === 'delete') {
      const resources = Array.isArray(body.resources) ? body.resources : [];
      const storageKeys = resources
        .map((resource) => {
          if (resource && typeof resource === 'object') {
            const key = (resource as Record<string, unknown>).public_id;
            return typeof key === 'string' && key.trim() ? key.trim() : null;
          }
          return null;
        })
        .filter((key): key is string => Boolean(key));

      if (storageKeys.length === 0) {
        return {
          type: 'IGNORED',
          eventKey,
          reason: 'DELETE_NOTIFICATION_WITHOUT_RESOURCES',
        };
      }

      return {
        type: 'ASSET_DELETED',
        storageKeys,
        eventKey,
      };
    }

    const publicId =
      typeof body.public_id === 'string' && body.public_id.trim()
        ? body.public_id.trim()
        : null;

    if (
      notificationType === 'upload_failed' ||
      (publicId && body.error !== undefined && body.error !== null)
    ) {
      if (!publicId) {
        return {
          type: 'IGNORED',
          eventKey,
          reason: 'FAILURE_NOTIFICATION_WITHOUT_PUBLIC_ID',
        };
      }

      const errorMessage =
        typeof body.error === 'string'
          ? body.error
          : body.error &&
              typeof body.error === 'object' &&
              typeof (body.error as Record<string, unknown>).message === 'string'
            ? ((body.error as Record<string, unknown>).message as string)
            : 'Storage provider reported upload failure.';

      return {
        type: 'UPLOAD_FAILED',
        storageKey: publicId,
        eventKey,
        reason: errorMessage,
      };
    }

    if (
      notificationType === 'upload' ||
      (notificationType === undefined && publicId && typeof body.secure_url === 'string')
    ) {
      const secureUrl =
        typeof body.secure_url === 'string' ? body.secure_url.trim() : '';
      const bytes = typeof body.bytes === 'number' ? body.bytes : Number(body.bytes);

      if (!publicId || !secureUrl) {
        return {
          type: 'IGNORED',
          eventKey,
          reason: 'UPLOAD_NOTIFICATION_INCOMPLETE',
        };
      }

      return {
        type: 'UPLOAD_COMPLETED',
        storageKey: publicId,
        eventKey,
        assetUrl: secureUrl,
        sizeBytes: Number.isFinite(bytes) ? Math.trunc(bytes) : 0,
        width: this.toPositiveIntOrNull(body.width),
        height: this.toPositiveIntOrNull(body.height),
        format: typeof body.format === 'string' && body.format.trim() ? body.format.trim() : null,
        resourceType:
          typeof body.resource_type === 'string' && body.resource_type.trim()
            ? body.resource_type.trim().toLowerCase()
            : null,
      };
    }

    return {
      type: 'IGNORED',
      eventKey,
      reason: `UNSUPPORTED_NOTIFICATION_TYPE:${notificationType ?? 'none'}`,
    };
  }

  public async deleteAsset(storageKey: string): Promise<DeleteAssetResult> {
    const { cloudName, apiKey, apiSecret } = this.requireConfig();
    const timestamp = Math.floor(Date.now() / 1000);
    const params: Record<string, string> = {
      invalidate: 'true',
      public_id: storageKey,
      timestamp: String(timestamp),
    };
    const signature = this.signParams(params, apiSecret);

    const form = new URLSearchParams({
      ...params,
      api_key: apiKey,
      signature,
    });

    const url = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (error) {
      throw new BadGatewayException({
        error: 'MEDIA_STORAGE_DELETE_FAILED',
        message: `Failed to communicate with media storage provider: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      });
    }

    if (!response.ok) {
      throw new BadGatewayException({
        error: 'MEDIA_STORAGE_DELETE_FAILED',
        message: `Media storage provider rejected delete request with HTTP ${response.status}.`,
      });
    }

    const body = (await response.json().catch(() => ({}))) as { result?: unknown };
    if (body.result === 'ok') {
      return { deleted: true, notFound: false };
    }
    if (body.result === 'not found') {
      return { deleted: false, notFound: true };
    }

    throw new BadGatewayException({
      error: 'MEDIA_STORAGE_DELETE_FAILED',
      message: 'Media storage provider returned an unexpected delete response.',
    });
  }

  private requireConfig(): CloudinaryConfig {
    const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } =
      this.config;
    if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
      throw new ServiceUnavailableException({
        error: 'MEDIA_STORAGE_NOT_CONFIGURED',
        message: 'Media storage provider is not configured.',
      });
    }

    return {
      cloudName: cloudinaryCloudName,
      apiKey: cloudinaryApiKey,
      apiSecret: cloudinaryApiSecret,
    };
  }

  private signParams(params: Record<string, string>, apiSecret: string): string {
    const serialized = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');
    return createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
  }

  private getHeader(
    headers: Record<string, string | string[] | undefined>,
    name: string,
  ): string | undefined {
    const target = name.toLowerCase();
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === target) {
        return Array.isArray(value) ? value[0]?.trim() : value?.trim();
      }
    }
    return undefined;
  }

  private safeEqualHex(actual: string, expected: string): boolean {
    if (!/^[a-f0-9]+$/.test(actual) || actual.length !== expected.length) {
      return false;
    }
    return timingSafeEqual(
      Buffer.from(actual, 'hex'),
      Buffer.from(expected, 'hex'),
    );
  }

  private toPositiveIntOrNull(value: unknown): number | null {
    const num = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(num) || num <= 0) {
      return null;
    }
    return Math.trunc(num);
  }
}
