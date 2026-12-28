import { AdminRole } from '../../src/modules/identity/domain/entities/admin.entity';
import { AccessTokenClaims } from '../../src/modules/identity/application/ports/token-service.port';
import { AppConfigPort } from '../../src/shared/application/ports/app-config.port';
import { ClockPort } from '../../src/shared/application/ports/clock.port';
import { IdGeneratorPort } from '../../src/shared/application/ports/id-generator.port';
import { TransactionManagerPort } from '../../src/shared/application/ports/transaction-manager.port';
import {
  ConflictDomainException,
  EntityNotFoundDomainException,
  ForbiddenDomainException,
} from '../../src/shared/domain/exceptions/domain.exception';
import { MediaCatalogAccessPort } from '../../src/modules/media/application/ports/media-catalog-access.port';
import {
  MediaStoragePort,
  NormalizedWebhookEvent,
} from '../../src/modules/media/application/ports/media-storage.port';
import { MediaUploadRepositoryPort } from '../../src/modules/media/application/ports/media-upload-repository.port';
import { AuthorizeMediaUploadUseCase } from '../../src/modules/media/application/use-cases/authorize-media-upload.use-case';
import { DeleteMediaUploadUseCase } from '../../src/modules/media/application/use-cases/delete-media-upload.use-case';
import { GetMediaUploadUseCase } from '../../src/modules/media/application/use-cases/get-media-upload.use-case';
import { ListProductMediaUploadsUseCase } from '../../src/modules/media/application/use-cases/list-product-media-uploads.use-case';
import { ProcessMediaWebhookUseCase } from '../../src/modules/media/application/use-cases/process-media-webhook.use-case';
import {
  MediaUpload,
  MediaUploadPurpose,
  MediaUploadStatus,
} from '../../src/modules/media/domain/entities/media-upload.entity';

describe('Media upload use cases', () => {
  const now = new Date('2026-12-27T20:00:00.000Z');
  const admin: AccessTokenClaims = {
    sub: 'admin-1',
    sid: 'sid-a',
    email: 'admin@surpreenda.ao',
    actorType: 'ADMIN',
    role: AdminRole.SUPER_ADMIN,
  };
  const owner: AccessTokenClaims = {
    sub: 'user-owner',
    sid: 'sid-o',
    email: 'owner@example.com',
    actorType: 'USER',
  };
  const otherUser: AccessTokenClaims = {
    sub: 'user-other',
    sid: 'sid-x',
    email: 'other@example.com',
    actorType: 'USER',
  };

  const config: AppConfigPort = {
    nodeEnv: 'test',
    port: 3000,
    corsOrigins: [],
    jwtAccessSecret: 'a'.repeat(32),
    jwtAccessExpiresIn: '15m',
    jwtRefreshSecret: 'b'.repeat(32),
    jwtRefreshExpiresIn: '7d',
    bcryptSaltRounds: 4,
    mediaUploadMaxBytes: 5 * 1024 * 1024,
    mediaUploadTtlSeconds: 900,
    mediaWebhookToleranceSeconds: 300,
  };

  const buildHarness = () => {
    const uploads = new Map<string, MediaUpload>();
    let seq = 0;

    const uploadRepo: jest.Mocked<MediaUploadRepositoryPort> = {
      save: jest.fn(async (u) => {
        uploads.set(u.id, u);
      }),
      findById: jest.fn(async (id) => uploads.get(id) ?? null),
      findByStorageKey: jest.fn(
        async (key) => [...uploads.values()].find((u) => u.storageKey === key) ?? null,
      ),
      findByProductId: jest.fn(async (productId, pagination, filters) => {
        const filtered = [...uploads.values()].filter((u) => {
          if (u.productId !== productId) return false;
          if (filters?.status) return u.status === filters.status;
          if (!filters?.includeDeleted && u.status === MediaUploadStatus.DELETED) {
            return false;
          }
          return true;
        });
        return {
          items: filtered,
          total: filtered.length,
          page: pagination.page,
          limit: pagination.limit,
          totalPages: 1,
        };
      }),
    };

    const catalogAccess: jest.Mocked<MediaCatalogAccessPort> = {
      findProductWithStore: jest.fn(async (productId) =>
        productId === 'prod-owned'
          ? { productId, storeId: 'store-owned', ownerUserId: owner.sub, imageCount: 0 }
          : null,
      ),
      findStoreOwner: jest.fn(async (storeId) =>
        storeId === 'store-owned'
          ? { storeId, ownerUserId: owner.sub }
          : null,
      ),
      syncProductImage: jest.fn(async (_input) => undefined),
      assertCanRemoveProductImage: jest.fn(async (_input) => undefined),
      removeProductImage: jest.fn(async (_input) => undefined),
      countActiveReadyGiftsReferencingMedia: jest.fn(async (_params) => 0),
    };

    let nextWebhookEvent: NormalizedWebhookEvent = {
      type: 'IGNORED',
      eventKey: 'evt-0',
      reason: 'NONE',
    };

    const storage: jest.Mocked<MediaStoragePort> = {
      providerName: 'cloudinary',
      createUploadAuthorization: jest.fn((input) => ({
        provider: 'cloudinary',
        storageKey: `key/${input.uploadId}`,
        method: 'POST',
        url: 'https://storage.example/upload',
        fileFieldName: 'file',
        fields: { token: 'signed' },
        expiresAt: input.expiresAt,
      })),
      verifyAndParseWebhook: jest.fn((_input) => nextWebhookEvent),
      deleteAsset: jest.fn(async (_storageKey) => ({ deleted: true, notFound: false })),
    };

    const txManager: TransactionManagerPort = {
      run: jest.fn(async (work) => work()),
    };
    const idGenerator: IdGeneratorPort = {
      generate: jest.fn(() => `id-${++seq}`),
    };
    const clock: ClockPort = {
      now: jest.fn(() => now),
    };

    return {
      uploads,
      uploadRepo,
      catalogAccess,
      storage,
      setWebhookEvent: (event: NormalizedWebhookEvent) => {
        nextWebhookEvent = event;
      },
      authorize: new AuthorizeMediaUploadUseCase(
        uploadRepo,
        catalogAccess,
        storage,
        config,
        idGenerator,
        clock,
      ),
      listByProduct: new ListProductMediaUploadsUseCase(
        uploadRepo,
        catalogAccess,
        clock,
      ),
      getUpload: new GetMediaUploadUseCase(uploadRepo, catalogAccess, clock),
      webhook: new ProcessMediaWebhookUseCase(
        storage,
        uploadRepo,
        catalogAccess,
        txManager,
        config,
        idGenerator,
        clock,
      ),
      deleteUpload: new DeleteMediaUploadUseCase(
        uploadRepo,
        catalogAccess,
        storage,
        txManager,
        clock,
      ),
    };
  };

  it('authorizes upload for store owner and admin without leaking provider keys', async () => {
    const h = buildHarness();

    const ownerUpload = await h.authorize.execute({
      actor: owner,
      purpose: MediaUploadPurpose.PRODUCT_IMAGE,
      productId: 'prod-owned',
      fileName: 'foto.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 12000,
    });

    expect(ownerUpload.status).toBe(MediaUploadStatus.PENDING);
    expect(ownerUpload.upload.url).toBe('https://storage.example/upload');
    expect((ownerUpload as unknown as Record<string, unknown>).storageKey).toBeUndefined();
    expect((ownerUpload as unknown as Record<string, unknown>).provider).toBeUndefined();

    // Another user cannot authorize, list, read, or delete
    await expect(
      h.authorize.execute({
        actor: otherUser,
        purpose: MediaUploadPurpose.PRODUCT_IMAGE,
        productId: 'prod-owned',
        fileName: 'x.jpg',
        contentType: 'image/jpeg',
        sizeBytes: 100,
      }),
    ).rejects.toThrow(ForbiddenDomainException);

    await expect(
      h.authorize.execute({
        actor: owner,
        purpose: MediaUploadPurpose.READY_GIFT_COVER,
        fileName: 'cover.jpg',
        contentType: 'image/jpeg',
        sizeBytes: 100,
      }),
    ).rejects.toThrow(ForbiddenDomainException);

    await expect(h.getUpload.execute(otherUser, ownerUpload.id)).rejects.toThrow(
      ForbiddenDomainException,
    );
    await expect(
      h.listByProduct.execute({ actor: otherUser, productId: 'prod-owned' }),
    ).rejects.toThrow(ForbiddenDomainException);
    await expect(
      h.deleteUpload.execute(otherUser, ownerUpload.id),
    ).rejects.toThrow(ForbiddenDomainException);

    // Admin can authorize ReadyGift cover
    const cover = await h.authorize.execute({
      actor: admin,
      purpose: MediaUploadPurpose.READY_GIFT_COVER,
      fileName: 'cover.png',
      contentType: 'image/png',
      sizeBytes: 5000,
    });
    expect(cover.purpose).toBe(MediaUploadPurpose.READY_GIFT_COVER);
  });

  it('processes webhook completion idempotently and syncs ProductImage', async () => {
    const h = buildHarness();
    const created = await h.authorize.execute({
      actor: owner,
      purpose: MediaUploadPurpose.PRODUCT_IMAGE,
      productId: 'prod-owned',
      fileName: 'lamp.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 2048,
      altText: 'Lamp',
      sortOrder: 1,
    });

    h.setWebhookEvent({
      type: 'UPLOAD_COMPLETED',
      storageKey: `key/${created.id}`,
      eventKey: 'evt-complete-1',
      assetUrl: 'https://cdn.example/lamp.jpg',
      sizeBytes: 2000,
      width: 600,
      height: 600,
      format: 'jpg',
    });

    const first = await h.webhook.execute({
      rawBody: '{}',
      headers: {},
      payload: {},
    });
    expect(first).toEqual({
      received: true,
      processed: true,
      uploadId: created.id,
      status: MediaUploadStatus.READY,
    });
    expect(h.catalogAccess.syncProductImage).toHaveBeenCalledTimes(1);

    // Retry is idempotent
    const second = await h.webhook.execute({
      rawBody: '{}',
      headers: {},
      payload: {},
    });
    expect(second).toMatchObject({
      received: true,
      processed: false,
      uploadId: created.id,
      status: MediaUploadStatus.READY,
    });
    expect(h.catalogAccess.syncProductImage).toHaveBeenCalledTimes(1);
  });

  it('rejects oversized webhook assets and triggers best-effort storage cleanup', async () => {
    const h = buildHarness();
    const created = await h.authorize.execute({
      actor: owner,
      purpose: MediaUploadPurpose.PRODUCT_IMAGE,
      productId: 'prod-owned',
      fileName: 'big.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 1000,
    });

    h.setWebhookEvent({
      type: 'UPLOAD_COMPLETED',
      storageKey: `key/${created.id}`,
      eventKey: 'evt-big',
      assetUrl: 'https://cdn.example/big.jpg',
      sizeBytes: 10 * 1024 * 1024,
      width: 4000,
      height: 4000,
      format: 'jpg',
    });

    const result = await h.webhook.execute({
      rawBody: '{}',
      headers: {},
      payload: {},
    });
    expect(result).toMatchObject({
      received: true,
      processed: true,
      uploadId: created.id,
      status: MediaUploadStatus.FAILED,
      reason: 'ASSET_VALIDATION_FAILED',
    });
    expect(h.catalogAccess.syncProductImage).not.toHaveBeenCalled();
    expect(h.storage.deleteAsset).toHaveBeenCalledWith(`key/${created.id}`);
  });

  it('rejects non-image resourceType and missing format on webhook completion', async () => {
    const h = buildHarness();
    const first = await h.authorize.execute({
      actor: owner,
      purpose: MediaUploadPurpose.PRODUCT_IMAGE,
      productId: 'prod-owned',
      fileName: 'photo.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 1000,
    });

    h.setWebhookEvent({
      type: 'UPLOAD_COMPLETED',
      storageKey: `key/${first.id}`,
      eventKey: 'evt-raw',
      assetUrl: 'https://cdn.example/file.bin',
      sizeBytes: 1000,
      width: null,
      height: null,
      format: null,
      resourceType: 'raw',
    });

    const rawOutcome = await h.webhook.execute({
      rawBody: '{}',
      headers: {},
      payload: {},
    });
    expect(rawOutcome).toMatchObject({
      received: true,
      processed: true,
      uploadId: first.id,
      status: MediaUploadStatus.FAILED,
      reason: 'ASSET_VALIDATION_FAILED',
    });
    expect(h.storage.deleteAsset).toHaveBeenCalledWith(`key/${first.id}`);

    const second = await h.authorize.execute({
      actor: owner,
      purpose: MediaUploadPurpose.PRODUCT_IMAGE,
      productId: 'prod-owned',
      fileName: 'photo2.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 1000,
    });

    h.setWebhookEvent({
      type: 'UPLOAD_COMPLETED',
      storageKey: `key/${second.id}`,
      eventKey: 'evt-no-format',
      assetUrl: 'https://cdn.example/noext',
      sizeBytes: 1000,
      width: 500,
      height: 500,
      format: null,
      resourceType: 'image',
    });

    const noFormatOutcome = await h.webhook.execute({
      rawBody: '{}',
      headers: {},
      payload: {},
    });
    expect(noFormatOutcome).toMatchObject({
      received: true,
      processed: true,
      uploadId: second.id,
      status: MediaUploadStatus.FAILED,
      reason: 'ASSET_VALIDATION_FAILED',
    });
    expect(h.catalogAccess.syncProductImage).not.toHaveBeenCalled();
  });

  it('blocks deletion when referenced by active ReadyGift and succeeds after unlinking', async () => {
    const h = buildHarness();
    const cover = await h.authorize.execute({
      actor: admin,
      purpose: MediaUploadPurpose.READY_GIFT_COVER,
      fileName: 'cover.webp',
      contentType: 'image/webp',
      sizeBytes: 2048,
    });

    h.catalogAccess.countActiveReadyGiftsReferencingMedia.mockResolvedValueOnce(1);
    await expect(h.deleteUpload.execute(admin, cover.id)).rejects.toThrow(
      ConflictDomainException,
    );
    expect(h.storage.deleteAsset).not.toHaveBeenCalled();

    h.catalogAccess.countActiveReadyGiftsReferencingMedia.mockResolvedValue(0);
    const deleted = await h.deleteUpload.execute(admin, cover.id);
    expect(deleted.status).toBe(MediaUploadStatus.DELETED);
    expect(h.storage.deleteAsset).toHaveBeenCalledWith(`key/${cover.id}`);

    // Deleting again conflicts
    await expect(h.deleteUpload.execute(admin, cover.id)).rejects.toThrow(
      ConflictDomainException,
    );

    // Missing upload returns 404
    await expect(h.getUpload.execute(admin, 'missing-id')).rejects.toThrow(
      EntityNotFoundDomainException,
    );
  });
});
