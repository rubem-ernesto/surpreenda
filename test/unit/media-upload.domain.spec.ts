import { ValidationDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import {
  MediaUpload,
  MediaUploadPurpose,
  MediaUploadStatus,
  sanitizeFileName,
} from '../../src/modules/media/domain/entities/media-upload.entity';

describe('MediaUpload domain entity', () => {
  const now = new Date('2026-12-27T20:00:00.000Z');
  const expiresAt = new Date('2026-12-27T20:15:00.000Z');

  const createSample = (overrides: Partial<Parameters<typeof MediaUpload.createPending>[0]> = {}) =>
    MediaUpload.createPending({
      id: '11111111-1111-4111-8111-111111111111',
      productId: '22222222-2222-4222-8222-222222222222',
      storeId: '33333333-3333-4333-8333-333333333333',
      purpose: MediaUploadPurpose.PRODUCT_IMAGE,
      requestedById: '44444444-4444-4444-8444-444444444444',
      requestedByActorType: 'USER',
      provider: 'cloudinary',
      storageKey: 'surpreenda/products/p/u',
      fileName: '../../unsafe path/Foto Produto?.JPG',
      contentType: 'image/jpeg',
      declaredSizeBytes: 1024,
      maxSizeBytes: 1024 * 1024,
      altText: 'Foto frontal',
      sortOrder: 0,
      expiresAt,
      now,
      ...overrides,
    });

  it('sanitizes file name and creates a valid PENDING upload', () => {
    const upload = createSample();
    expect(upload.status).toBe(MediaUploadStatus.PENDING);
    expect(upload.fileName).toBe('Foto Produto_.JPG');
    expect(upload.isExpiredAt(new Date('2026-12-27T20:10:00.000Z'))).toBe(false);
    expect(upload.isExpiredAt(new Date('2026-12-27T20:15:00.000Z'))).toBe(true);
    expect(sanitizeFileName('a\\b\\c.png')).toBe('c.png');
  });

  it('enforces purpose/productId rules', () => {
    expect(() =>
      createSample({ purpose: MediaUploadPurpose.PRODUCT_IMAGE, productId: null }),
    ).toThrow(ValidationDomainException);

    expect(() =>
      createSample({
        purpose: MediaUploadPurpose.READY_GIFT_COVER,
        productId: '22222222-2222-4222-8222-222222222222',
      }),
    ).toThrow(ValidationDomainException);

    const cover = createSample({
      purpose: MediaUploadPurpose.READY_GIFT_COVER,
      productId: null,
      storeId: null,
      requestedByActorType: 'ADMIN',
    });
    expect(cover.productId).toBeNull();
  });

  it('rejects unsupported contentType, non-image extensions, extension/MIME mismatch, and oversized files', () => {
    expect(() => createSample({ contentType: 'application/pdf' })).toThrow(
      ValidationDomainException,
    );
    expect(() => createSample({ fileName: 'documento.pdf' })).toThrow(
      'Only image file extensions are allowed',
    );
    expect(() => createSample({ fileName: 'malware.exe' })).toThrow(
      'Only image file extensions are allowed',
    );
    expect(() => createSample({ fileName: 'vetor.svg' })).toThrow(
      'Only image file extensions are allowed',
    );
    expect(() => createSample({ fileName: 'semextensao' })).toThrow(
      'Only image file extensions are allowed',
    );
    expect(() =>
      createSample({ fileName: 'imagem.png', contentType: 'image/jpeg' }),
    ).toThrow('does not match contentType');
    expect(() => createSample({ declaredSizeBytes: 0 })).toThrow(
      ValidationDomainException,
    );
    expect(() =>
      createSample({ declaredSizeBytes: 5000, maxSizeBytes: 4000 }),
    ).toThrow(ValidationDomainException);
  });

  it('handles status transitions and idempotency safely', () => {
    const upload = createSample();

    expect(
      upload.markReady({
        assetUrl: 'https://res.cloudinary.com/demo/image/upload/v1/item.jpg',
        sizeBytes: 980,
        width: 800,
        height: 600,
        format: 'JPG',
        eventKey: 'evt-1',
        now: new Date('2026-12-27T20:01:00.000Z'),
      }),
    ).toBe(true);

    expect(upload.status).toBe(MediaUploadStatus.READY);
    expect(upload.format).toBe('jpg');
    expect(upload.isExpiredAt(new Date('2026-12-28T00:00:00.000Z'))).toBe(false);

    // Duplicate ready event is ignored
    expect(
      upload.markReady({
        assetUrl: 'https://res.cloudinary.com/demo/image/upload/v1/item.jpg',
        sizeBytes: 980,
        width: 800,
        height: 600,
        format: 'jpg',
        eventKey: 'evt-1',
        now: new Date('2026-12-27T20:02:00.000Z'),
      }),
    ).toBe(false);

    // Failure after READY is ignored
    expect(
      upload.markFailed({
        reason: 'late failure',
        eventKey: 'evt-2',
        now: new Date('2026-12-27T20:03:00.000Z'),
      }),
    ).toBe(false);
    expect(upload.status).toBe(MediaUploadStatus.READY);

    // Delete works once
    expect(
      upload.markDeleted({ now: new Date('2026-12-27T20:04:00.000Z') }),
    ).toBe(true);
    expect(upload.status).toBe(MediaUploadStatus.DELETED);
    expect(
      upload.markDeleted({ now: new Date('2026-12-27T20:05:00.000Z') }),
    ).toBe(false);

    // Late READY after DELETED is ignored
    expect(
      upload.markReady({
        assetUrl: 'https://res.cloudinary.com/demo/image/upload/v1/item.jpg',
        sizeBytes: 980,
        width: 800,
        height: 600,
        format: 'jpg',
        eventKey: 'evt-3',
        now: new Date('2026-12-27T20:06:00.000Z'),
      }),
    ).toBe(false);
  });

  it('rejects non-HTTPS asset URLs on markReady', () => {
    const upload = createSample();
    expect(() =>
      upload.markReady({
        assetUrl: 'http://insecure.example/item.jpg',
        sizeBytes: 100,
        width: 100,
        height: 100,
        format: 'jpg',
        now,
      }),
    ).toThrow(ValidationDomainException);
  });
});
