import { createHash } from 'node:crypto';
import { BadGatewayException, ServiceUnavailableException } from '@nestjs/common';
import { AppConfigPort } from '../../src/shared/application/ports/app-config.port';
import { UnauthorizedDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import { CloudinaryMediaStorageAdapter } from '../../src/modules/media/adapters/cloudinary-media-storage.adapter';
import { MediaUploadPurpose } from '../../src/modules/media/domain/entities/media-upload.entity';

describe('CloudinaryMediaStorageAdapter', () => {
  const baseConfig: AppConfigPort = {
    nodeEnv: 'test',
    port: 3000,
    corsOrigins: [],
    jwtAccessSecret: 'a'.repeat(32),
    jwtAccessExpiresIn: '15m',
    jwtRefreshSecret: 'b'.repeat(32),
    jwtRefreshExpiresIn: '7d',
    bcryptSaltRounds: 4,
    cloudinaryCloudName: 'test-cloud',
    cloudinaryApiKey: 'test-key',
    cloudinaryApiSecret: 'test-secret',
    mediaWebhookUrl: 'https://api.example.ao/api/v1/uploads/webhooks/provider',
    mediaUploadMaxBytes: 5 * 1024 * 1024,
    mediaUploadTtlSeconds: 900,
    mediaWebhookToleranceSeconds: 300,
  };

  const now = new Date('2026-12-27T20:00:00.000Z');
  const nowSeconds = Math.floor(now.getTime() / 1000);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates signed upload authorization with sorted params and notification_url', () => {
    const adapter = new CloudinaryMediaStorageAdapter(baseConfig);
    const result = adapter.createUploadAuthorization({
      uploadId: 'upload-1',
      purpose: MediaUploadPurpose.PRODUCT_IMAGE,
      productId: 'prod-1',
      fileName: 'photo.jpg',
      contentType: 'image/jpeg',
      sizeBytes: 1200,
      now,
      expiresAt: new Date(now.getTime() + 900_000),
    });

    expect(result.url).toBe('https://api.cloudinary.com/v1_1/test-cloud/image/upload');
    expect(result.storageKey).toBe('surpreenda/products/prod-1/upload-1');
    expect(result.fileFieldName).toBe('file');
    expect(result.fields.api_key).toBe('test-key');
    expect(result.fields.allowed_formats).toBe('jpg,jpeg,png,webp,gif,avif');
    expect(result.fields.notification_url).toBe(baseConfig.mediaWebhookUrl);

    const expectedString = `allowed_formats=jpg,jpeg,png,webp,gif,avif&folder=surpreenda/products/prod-1&notification_url=${baseConfig.mediaWebhookUrl}&overwrite=false&public_id=upload-1&timestamp=${nowSeconds}test-secret`;
    expect(result.fields.signature).toBe(
      createHash('sha1').update(expectedString).digest('hex'),
    );
  });

  it('throws 503 when storage credentials are missing', () => {
    const adapter = new CloudinaryMediaStorageAdapter({
      ...baseConfig,
      cloudinaryApiSecret: undefined,
    });
    expect(() =>
      adapter.createUploadAuthorization({
        uploadId: 'u1',
        purpose: MediaUploadPurpose.READY_GIFT_COVER,
        productId: null,
        fileName: 'cover.png',
        contentType: 'image/png',
        sizeBytes: 500,
        now,
        expiresAt: now,
      }),
    ).toThrow(ServiceUnavailableException);
  });

  it('verifies valid webhook signature and normalizes upload, failure, and delete events', () => {
    const adapter = new CloudinaryMediaStorageAdapter(baseConfig);
    const sign = (rawBody: string, ts = String(nowSeconds)) =>
      createHash('sha1').update(`${rawBody}${ts}test-secret`).digest('hex');

    const uploadPayload = {
      notification_type: 'upload',
      public_id: 'surpreenda/products/p1/u1',
      secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/v1/u1.jpg',
      bytes: 12345,
      width: 1000,
      height: 800,
      format: 'jpg',
    };
    const uploadRaw = JSON.stringify(uploadPayload);
    const uploadEvent = adapter.verifyAndParseWebhook({
      rawBody: uploadRaw,
      headers: {
        'x-cld-timestamp': String(nowSeconds),
        'x-cld-signature': sign(uploadRaw),
      },
      payload: uploadPayload,
      now,
    });
    expect(uploadEvent).toMatchObject({
      type: 'UPLOAD_COMPLETED',
      storageKey: 'surpreenda/products/p1/u1',
      assetUrl: uploadPayload.secure_url,
      sizeBytes: 12345,
      width: 1000,
      height: 800,
      format: 'jpg',
    });

    // SHA-256 webhook signature is also supported
    const sha256Event = adapter.verifyAndParseWebhook({
      rawBody: uploadRaw,
      headers: {
        'x-cld-timestamp': String(nowSeconds),
        'x-cld-signature': createHash('sha256')
          .update(`${uploadRaw}${nowSeconds}test-secret`)
          .digest('hex'),
      },
      payload: { ...uploadPayload, resource_type: 'image' },
      now,
    });
    expect(sha256Event).toMatchObject({
      type: 'UPLOAD_COMPLETED',
      resourceType: 'image',
    });

    const failPayload = {
      notification_type: 'upload_failed',
      public_id: 'surpreenda/products/p1/u2',
      error: { message: 'Corrupt image data' },
    };
    const failRaw = JSON.stringify(failPayload);
    expect(
      adapter.verifyAndParseWebhook({
        rawBody: failRaw,
        headers: {
          'x-cld-timestamp': String(nowSeconds),
          'x-cld-signature': sign(failRaw),
        },
        payload: failPayload,
        now,
      }),
    ).toMatchObject({
      type: 'UPLOAD_FAILED',
      storageKey: 'surpreenda/products/p1/u2',
      reason: 'Corrupt image data',
    });

    const deletePayload = {
      notification_type: 'delete',
      resources: [{ public_id: 'surpreenda/products/p1/u3' }],
    };
    const deleteRaw = JSON.stringify(deletePayload);
    expect(
      adapter.verifyAndParseWebhook({
        rawBody: deleteRaw,
        headers: {
          'x-cld-timestamp': String(nowSeconds),
          'x-cld-signature': sign(deleteRaw),
        },
        payload: deletePayload,
        now,
      }),
    ).toMatchObject({
      type: 'ASSET_DELETED',
      storageKeys: ['surpreenda/products/p1/u3'],
    });
  });

  it('rejects missing, stale, and invalid webhook signatures', () => {
    const adapter = new CloudinaryMediaStorageAdapter(baseConfig);
    const rawBody = JSON.stringify({ notification_type: 'upload' });

    expect(() =>
      adapter.verifyAndParseWebhook({ rawBody, headers: {}, payload: {}, now }),
    ).toThrow(UnauthorizedDomainException);

    expect(() =>
      adapter.verifyAndParseWebhook({
        rawBody,
        headers: {
          'x-cld-timestamp': String(nowSeconds - 600),
          'x-cld-signature': createHash('sha1')
            .update(`${rawBody}${nowSeconds - 600}test-secret`)
            .digest('hex'),
        },
        payload: {},
        now,
      }),
    ).toThrow(UnauthorizedDomainException);

    expect(() =>
      adapter.verifyAndParseWebhook({
        rawBody,
        headers: {
          'x-cld-timestamp': String(nowSeconds),
          'x-cld-signature': 'deadbeef',
        },
        payload: {},
        now,
      }),
    ).toThrow(UnauthorizedDomainException);
  });

  it('handles deleteAsset ok, not found, and error responses', async () => {
    const adapter = new CloudinaryMediaStorageAdapter(baseConfig);
    const fetchSpy = jest.spyOn(global, 'fetch');

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ result: 'ok' }), { status: 200 }),
    );
    expect(await adapter.deleteAsset('surpreenda/products/p/u')).toEqual({
      deleted: true,
      notFound: false,
    });

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ result: 'not found' }), { status: 200 }),
    );
    expect(await adapter.deleteAsset('surpreenda/products/p/missing')).toEqual({
      deleted: false,
      notFound: true,
    });

    fetchSpy.mockResolvedValueOnce(new Response('error', { status: 500 }));
    await expect(
      adapter.deleteAsset('surpreenda/products/p/fail'),
    ).rejects.toThrow(BadGatewayException);
  });
});
