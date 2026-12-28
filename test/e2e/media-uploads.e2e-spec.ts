import 'dotenv/config';
import { createHash, randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import {
  APP_CONFIG_PORT,
  AppConfigPort,
} from '../../src/shared/application/ports/app-config.port';
import { GlobalExceptionFilter } from '../../src/shared/infrastructure/http/domain-exception.filter';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';

describe('Media uploads API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let config: AppConfigPort;

  const runTag = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  const adminEmail = `e2e-media-admin-${runTag}@surpreenda.ao`;
  const adminPassword = 'E2eMediaAdminPass123!';
  const ownerEmail = `e2e-media-owner-${runTag}@example.com`;
  const otherEmail = `e2e-media-other-${runTag}@example.com`;
  const userPassword = 'UserPass123!';

  let adminToken = '';
  let ownerToken = '';
  let otherToken = '';
  let ownerUserId: string | null = null;
  let otherUserId: string | null = null;
  let storeId: string | null = null;
  let categoryId: string | null = null;
  let productId: string | null = null;
  let readyGiftId: string | null = null;
  const uploadIds: string[] = [];

  const signWebhook = (rawBody: string, timestamp: number) =>
    createHash('sha1')
      .update(`${rawBody}${timestamp}${config.cloudinaryApiSecret}`)
      .digest('hex');

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();

    prisma = app.get(PrismaService);
    config = app.get<AppConfigPort>(APP_CONFIG_PORT);

    await prisma.admin.create({
      data: {
        id: adminId,
        email: adminEmail,
        fullName: 'Media Admin',
        passwordHash: await bcrypt.hash(adminPassword, 4),
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
      },
    });

    const http = request(app.getHttpServer());
    const adminLogin = await http
      .post('/api/v1/admins/login')
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);
    adminToken = adminLogin.body.tokens.accessToken;

    const ownerReg = await http
      .post('/api/v1/users/register')
      .send({ email: ownerEmail, password: userPassword, fullName: 'Store Owner' })
      .expect(201);
    ownerUserId = ownerReg.body.user.id;
    ownerToken = ownerReg.body.tokens.accessToken;

    const otherReg = await http
      .post('/api/v1/users/register')
      .send({ email: otherEmail, password: userPassword, fullName: 'Other User' })
      .expect(201);
    otherUserId = otherReg.body.user.id;
    otherToken = otherReg.body.tokens.accessToken;

    const storeRes = await http
      .post('/api/v1/admin/stores')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Loja Media ${runTag}`, ownerUserId })
      .expect(201);
    storeId = storeRes.body.id;

    const catRes = await http
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Categoria Media ${runTag}`, description: 'Categoria E2E' })
      .expect(201);
    categoryId = catRes.body.id;

    const prodRes = await http
      .post('/api/v1/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        storeId,
        categoryId,
        name: `Produto Media ${runTag}`,
        description: 'Produto para testar fluxo de uploads',
        priceAmount: 200000,
        isIndividuallySellable: true,
      })
      .expect(201);
    productId = prodRes.body.id;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    if (prisma) {
      if (readyGiftId) {
        await prisma.readyGift.deleteMany({ where: { id: readyGiftId } });
      }
      if (uploadIds.length > 0) {
        await prisma.mediaUpload.deleteMany({ where: { id: { in: uploadIds } } });
      }
      if (productId) {
        await prisma.product.deleteMany({ where: { id: productId } });
      }
      if (storeId) {
        await prisma.store.deleteMany({ where: { id: storeId } });
      }
      if (categoryId) {
        await prisma.category.deleteMany({ where: { id: categoryId } });
      }
      for (const uid of [ownerUserId, otherUserId]) {
        if (uid) {
          await prisma.authSession.deleteMany({
            where: { subjectId: uid, actorType: 'USER' },
          });
          await prisma.user.deleteMany({ where: { id: uid } });
        }
      }
      await prisma.authSession.deleteMany({
        where: { subjectId: adminId, actorType: 'ADMIN' },
      });
      await prisma.admin.deleteMany({ where: { id: adminId } });
    }
    if (app) {
      await app.close();
    }
  });

  it('completes the full upload lifecycle without frontend: authorize, query, webhook, sync, integrity check, and delete', async () => {
    const http = request(app.getHttpServer());

    // 1. Unauthenticated rejected
    await http.post('/api/v1/uploads/authorize').send({}).expect(401);

    // 2. Other user forbidden from authorizing on someone else's product
    await http
      .post('/api/v1/uploads/authorize')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({
        purpose: 'PRODUCT_IMAGE',
        productId,
        fileName: 'blocked.jpg',
        contentType: 'image/jpeg',
        sizeBytes: 1024,
      })
      .expect(403);

    // 2b. Non-image extensions and MIME mismatch are blocked before authorization
    const pdfRes = await http
      .post('/api/v1/uploads/authorize')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        purpose: 'PRODUCT_IMAGE',
        productId,
        fileName: 'catalogo.pdf',
        contentType: 'image/jpeg',
        sizeBytes: 1024,
      })
      .expect(400);
    expect(pdfRes.body.error).toBe('INVALID_MEDIA_FILE_EXTENSION');

    const mismatchRes = await http
      .post('/api/v1/uploads/authorize')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        purpose: 'PRODUCT_IMAGE',
        productId,
        fileName: 'foto.png',
        contentType: 'image/jpeg',
        sizeBytes: 1024,
      })
      .expect(400);
    expect(mismatchRes.body.error).toBe('MEDIA_EXTENSION_CONTENT_TYPE_MISMATCH');

    // 3. Store owner authorizes product image upload
    const authRes = await http
      .post('/api/v1/uploads/authorize')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        purpose: 'PRODUCT_IMAGE',
        productId,
        fileName: 'candeeiro.jpg',
        contentType: 'image/jpeg',
        sizeBytes: 245760,
        altText: 'Candeeiro frontal',
        sortOrder: 0,
      })
      .expect(201);

    const uploadId = authRes.body.id as string;
    uploadIds.push(uploadId);

    expect(authRes.body.status).toBe('PENDING');
    expect(authRes.body.isExpired).toBe(false);
    expect(authRes.body.upload).toMatchObject({
      method: 'POST',
      fileFieldName: 'file',
    });
    expect(authRes.body.upload.fields.signature).toBeTruthy();
    expect(authRes.body.storageKey).toBeUndefined();
    expect(authRes.body.provider).toBeUndefined();

    // Fetch internal storageKey only to simulate storage provider webhook payload
    const dbRow = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: uploadId },
    });

    // 4. Other user cannot read upload or product uploads
    await http
      .get(`/api/v1/uploads/${uploadId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);
    await http
      .get(`/api/v1/products/${productId}/uploads`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    // 5. Store owner sees PENDING upload in list & detail
    const listPending = await http
      .get(`/api/v1/products/${productId}/uploads`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(listPending.body.total).toBe(1);
    expect(listPending.body.items[0].id).toBe(uploadId);
    expect(listPending.body.items[0].status).toBe('PENDING');

    // 6. Webhook rejects missing and invalid signatures
    const ts = Math.floor(Date.now() / 1000);
    const webhookPayload = {
      notification_type: 'upload',
      public_id: dbRow.storageKey,
      secure_url: `https://res.cloudinary.com/${config.cloudinaryCloudName}/image/upload/v1/${uploadId}.jpg`,
      bytes: 241000,
      width: 1200,
      height: 800,
      format: 'jpg',
    };
    const rawBody = JSON.stringify(webhookPayload);

    await http
      .post('/api/v1/uploads/webhooks/provider')
      .set('content-type', 'application/json')
      .send(rawBody)
      .expect(401);

    await http
      .post('/api/v1/uploads/webhooks/provider')
      .set('content-type', 'application/json')
      .set('x-cld-timestamp', String(ts))
      .set('x-cld-signature', '0'.repeat(40))
      .send(rawBody)
      .expect(401);

    // 7. Valid webhook completes upload and syncs ProductImage
    const webhookOk = await http
      .post('/api/v1/uploads/webhooks/provider')
      .set('content-type', 'application/json')
      .set('x-cld-timestamp', String(ts))
      .set('x-cld-signature', signWebhook(rawBody, ts))
      .send(rawBody)
      .expect(200);
    expect(webhookOk.body).toEqual({
      received: true,
      processed: true,
      uploadId,
      status: 'READY',
    });

    // Duplicate webhook is idempotent
    const webhookDup = await http
      .post('/api/v1/uploads/webhooks/provider')
      .set('content-type', 'application/json')
      .set('x-cld-timestamp', String(ts))
      .set('x-cld-signature', signWebhook(rawBody, ts))
      .send(rawBody)
      .expect(200);
    expect(webhookDup.body).toMatchObject({
      received: true,
      processed: false,
      uploadId,
      status: 'READY',
    });

    // 8. Upload detail shows READY and public product shows the synced image
    const readyRes = await http
      .get(`/api/v1/uploads/${uploadId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(readyRes.body.status).toBe('READY');
    expect(readyRes.body.asset).toEqual({
      url: webhookPayload.secure_url,
      width: 1200,
      height: 800,
      format: 'jpg',
    });

    const productRes = await http.get(`/api/v1/products/${productId}`).expect(200);
    expect(productRes.body.images).toHaveLength(1);
    expect(productRes.body.images[0].url).toBe(webhookPayload.secure_url);

    // 9. Delete removes asset from provider, removes ProductImage link, marks DELETED
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: 'ok' }), { status: 200 }),
      );

    await http
      .delete(`/api/v1/uploads/${uploadId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .expect(403);

    const deleteRes = await http
      .delete(`/api/v1/uploads/${uploadId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(deleteRes.body.status).toBe('DELETED');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Product image link removed
    const productAfterDelete = await http
      .get(`/api/v1/products/${productId}`)
      .expect(200);
    expect(productAfterDelete.body.images).toHaveLength(0);

    // Excluded by default from product uploads list, included when requested
    const activeList = await http
      .get(`/api/v1/products/${productId}/uploads`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
    expect(activeList.body.total).toBe(0);

    const allList = await http
      .get(`/api/v1/products/${productId}/uploads`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .query({ includeDeleted: 'true' })
      .expect(200);
    expect(allList.body.total).toBe(1);
    expect(allList.body.items[0].status).toBe('DELETED');

    // Second delete returns 409 MEDIA_ALREADY_DELETED
    const delAgain = await http
      .delete(`/api/v1/uploads/${uploadId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(409);
    expect(delAgain.body.error).toBe('MEDIA_ALREADY_DELETED');

    // 10. ReadyGift cover relational integrity blocks deletion
    const coverAuth = await http
      .post('/api/v1/uploads/authorize')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        purpose: 'READY_GIFT_COVER',
        fileName: 'gift-cover.png',
        contentType: 'image/png',
        sizeBytes: 50000,
      })
      .expect(201);
    const coverId = coverAuth.body.id as string;
    uploadIds.push(coverId);

    const coverRow = await prisma.mediaUpload.findUniqueOrThrow({
      where: { id: coverId },
    });
    const coverPayload = {
      notification_type: 'upload',
      public_id: coverRow.storageKey,
      secure_url: `https://res.cloudinary.com/${config.cloudinaryCloudName}/image/upload/v1/${coverId}.png`,
      bytes: 49500,
      width: 1000,
      height: 1000,
      format: 'png',
    };
    const coverRaw = JSON.stringify(coverPayload);
    await http
      .post('/api/v1/uploads/webhooks/provider')
      .set('content-type', 'application/json')
      .set('x-cld-timestamp', String(ts))
      .set('x-cld-signature', signWebhook(coverRaw, ts))
      .send(coverRaw)
      .expect(200);

    const giftRes = await http
      .post('/api/v1/admin/ready-gifts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Gift Media ${runTag}`,
        description: 'Ready gift using uploaded cover',
        priceAmount: 300000,
        coverImagePublicId: coverRow.storageKey,
        coverImageUrl: coverPayload.secure_url,
        status: 'DRAFT',
        items: [{ productId, quantity: 1 }],
      })
      .expect(201);
    readyGiftId = giftRes.body.id;

    const blockedDelete = await http
      .delete(`/api/v1/uploads/${coverId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(409);
    expect(blockedDelete.body.error).toBe('MEDIA_IN_USE_BY_READY_GIFT');

    // Archive ReadyGift -> deletion now succeeds
    await http
      .delete(`/api/v1/admin/ready-gifts/${readyGiftId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ result: 'ok' }), { status: 200 }),
      );
    await http
      .delete(`/api/v1/uploads/${coverId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});
