import { Inject, Injectable, Logger } from '@nestjs/common';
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
  TRANSACTION_MANAGER_PORT,
  TransactionManagerPort,
} from '../../../../shared/application/ports/transaction-manager.port';
import { ALLOWED_MEDIA_FORMATS } from '../../domain/entities/media-upload.entity';
import { ProcessMediaWebhookOutput } from '../mappers/media-output.mapper';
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

export interface ProcessMediaWebhookInput {
  rawBody: string;
  headers: Record<string, string | string[] | undefined>;
  payload: unknown;
}

@Injectable()
export class ProcessMediaWebhookUseCase {
  private readonly logger = new Logger(ProcessMediaWebhookUseCase.name);

  constructor(
    @Inject(MEDIA_STORAGE_PORT)
    private readonly storage: MediaStoragePort,
    @Inject(MEDIA_UPLOAD_REPOSITORY_PORT)
    private readonly uploadRepository: MediaUploadRepositoryPort,
    @Inject(MEDIA_CATALOG_ACCESS_PORT)
    private readonly catalogAccess: MediaCatalogAccessPort,
    @Inject(TRANSACTION_MANAGER_PORT)
    private readonly transactionManager: TransactionManagerPort,
    @Inject(APP_CONFIG_PORT)
    private readonly config: AppConfigPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(
    input: ProcessMediaWebhookInput,
  ): Promise<ProcessMediaWebhookOutput> {
    const now = this.clock.now();
    const event = this.storage.verifyAndParseWebhook({
      rawBody: input.rawBody,
      headers: input.headers,
      payload: input.payload,
      now,
    });

    if (event.type === 'IGNORED') {
      return {
        received: true,
        processed: false,
        reason: event.reason,
      };
    }

    if (event.type === 'ASSET_DELETED') {
      const processedIds: string[] = [];
      for (const storageKey of event.storageKeys) {
        const deletedId = await this.transactionManager.run(async () => {
          const upload = await this.uploadRepository.findByStorageKey(storageKey);
          if (!upload) {
            return null;
          }
          const changed = upload.markDeleted({ eventKey: event.eventKey, now });
          if (!changed) {
            return null;
          }
          await this.uploadRepository.save(upload);
          if (upload.productId) {
            await this.catalogAccess.removeProductImage({
              productId: upload.productId,
              storageKey: upload.storageKey,
              assetUrl: upload.assetUrl,
            });
          }
          return upload.id;
        });
        if (deletedId) {
          processedIds.push(deletedId);
        }
      }

      return {
        received: true,
        processed: processedIds.length > 0,
        uploadIds: processedIds,
        ...(processedIds.length === 0 ? { reason: 'NO_MATCHING_ACTIVE_UPLOADS' } : {}),
      };
    }

    if (event.type === 'UPLOAD_FAILED') {
      return this.transactionManager.run(async () => {
        const upload = await this.uploadRepository.findByStorageKey(event.storageKey);
        if (!upload) {
          return {
            received: true,
            processed: false,
            reason: 'UPLOAD_NOT_FOUND',
          };
        }

        const changed = upload.markFailed({
          reason: event.reason,
          eventKey: event.eventKey,
          now,
        });
        if (!changed) {
          return {
            received: true,
            processed: false,
            uploadId: upload.id,
            status: upload.status,
            reason: 'EVENT_IGNORED_FOR_CURRENT_STATUS',
          };
        }

        await this.uploadRepository.save(upload);
        return {
          received: true,
          processed: true,
          uploadId: upload.id,
          status: upload.status,
        };
      });
    }

    // UPLOAD_COMPLETED
    const validationError = this.validateCompletedAsset(event);
    if (validationError) {
      const outcome = await this.transactionManager.run(async () => {
        const upload = await this.uploadRepository.findByStorageKey(event.storageKey);
        if (!upload) {
          return {
            received: true as const,
            processed: false,
            reason: 'UPLOAD_NOT_FOUND',
          };
        }

        const changed = upload.markFailed({
          reason: validationError,
          eventKey: event.eventKey,
          now,
        });
        if (!changed) {
          return {
            received: true as const,
            processed: false,
            uploadId: upload.id,
            status: upload.status,
            reason: 'EVENT_IGNORED_FOR_CURRENT_STATUS',
          };
        }

        await this.uploadRepository.save(upload);
        return {
          received: true as const,
          processed: true,
          uploadId: upload.id,
          status: upload.status,
          reason: 'ASSET_VALIDATION_FAILED',
        };
      });

      if (outcome.processed) {
        await this.storage.deleteAsset(event.storageKey).catch((error) => {
          this.logger.warn(
            `Failed to clean up rejected asset ${event.storageKey}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        });
      }

      return outcome;
    }

    return this.transactionManager.run(async () => {
      const upload = await this.uploadRepository.findByStorageKey(event.storageKey);
      if (!upload) {
        return {
          received: true,
          processed: false,
          reason: 'UPLOAD_NOT_FOUND',
        };
      }

      const changed = upload.markReady({
        assetUrl: event.assetUrl,
        sizeBytes: event.sizeBytes,
        width: event.width,
        height: event.height,
        format: event.format,
        eventKey: event.eventKey,
        now,
      });
      if (!changed) {
        return {
          received: true,
          processed: false,
          uploadId: upload.id,
          status: upload.status,
          reason: 'EVENT_IGNORED_FOR_CURRENT_STATUS',
        };
      }

      await this.uploadRepository.save(upload);

      if (upload.productId && upload.assetUrl) {
        await this.catalogAccess.syncProductImage({
          imageId: this.idGenerator.generate(),
          productId: upload.productId,
          storageKey: upload.storageKey,
          url: upload.assetUrl,
          altText: upload.altText,
          sortOrder: upload.sortOrder,
          now,
        });
      }

      return {
        received: true,
        processed: true,
        uploadId: upload.id,
        status: upload.status,
      };
    });
  }

  private validateCompletedAsset(event: {
    assetUrl: string;
    sizeBytes: number;
    format: string | null;
    resourceType?: string | null;
  }): string | null {
    if (event.resourceType && event.resourceType.toLowerCase() !== 'image') {
      return `Only image resources are allowed (received "${event.resourceType}").`;
    }
    if (!event.assetUrl.startsWith('https://')) {
      return 'Uploaded asset URL must use HTTPS.';
    }
    if (!Number.isFinite(event.sizeBytes) || event.sizeBytes <= 0) {
      return 'Uploaded asset size is invalid.';
    }
    if (event.sizeBytes > this.config.mediaUploadMaxBytes) {
      return `Uploaded file exceeds maximum allowed size of ${this.config.mediaUploadMaxBytes} bytes.`;
    }
    if (!event.format) {
      return `Uploaded asset format is required. Allowed formats: ${ALLOWED_MEDIA_FORMATS.join(', ')}.`;
    }
    if (
      !ALLOWED_MEDIA_FORMATS.includes(
        event.format.toLowerCase() as (typeof ALLOWED_MEDIA_FORMATS)[number],
      )
    ) {
      return `Uploaded file format (${event.format}) is not allowed.`;
    }
    return null;
  }
}
