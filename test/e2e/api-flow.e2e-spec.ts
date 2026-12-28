import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module';
import { GlobalExceptionFilter } from '../../src/shared/infrastructure/http/domain-exception.filter';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';

describe('SURPREENDA API (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const runTag = randomUUID().slice(0, 8);
  const adminId = randomUUID();
  const adminEmail = `e2e-admin-${runTag}@surpreenda.ao`;
  const adminPassword = 'E2eAdminPass123!';
  const userEmail = `e2e-user-${runTag}@example.com`;
  const initialUserPassword = 'UserPass123!';
  const updatedUserPassword = 'UserNewPass123!';

  let createdUserId: string | null = null;
  let createdCategoryId: string | null = null;
  let createdStoreId: string | null = null;
  const createdProductIds: string[] = [];
  let createdReadyGiftId: string | null = null;
  const createdOrderIds: string[] = [];
  let previousOrderSettings: {
    dailyOrderLimit: number;
    updatedByAdminId: string | null;
    updatedAt: Date;
  } | null = null;
  let hadOrderSettingsRow = false;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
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

    const existingSettings = await prisma.orderSettings.findUnique({
      where: { id: 'default' },
    });
    if (existingSettings) {
      hadOrderSettingsRow = true;
      previousOrderSettings = {
        dailyOrderLimit: existingSettings.dailyOrderLimit,
        updatedByAdminId: existingSettings.updatedByAdminId,
        updatedAt: existingSettings.updatedAt,
      };
    }

    const passwordHash = await bcrypt.hash(adminPassword, 4);
    await prisma.admin.create({
      data: {
        id: adminId,
        email: adminEmail,
        fullName: 'E2E Super Admin',
        passwordHash,
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
      },
    });
  });

  afterAll(async () => {
    if (prisma) {
      if (createdOrderIds.length > 0) {
        await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
      }
      if (createdUserId) {
        await prisma.cart.deleteMany({ where: { userId: createdUserId } });
        await prisma.customGift.deleteMany({ where: { userId: createdUserId } });
        await prisma.recipient.deleteMany({ where: { userId: createdUserId } });
        await prisma.authSession.deleteMany({
          where: { subjectId: createdUserId, actorType: 'USER' },
        });
        await prisma.user.deleteMany({ where: { id: createdUserId } });
      }
      if (createdReadyGiftId) {
        await prisma.readyGift.deleteMany({ where: { id: createdReadyGiftId } });
      }
      if (createdProductIds.length > 0) {
        await prisma.product.deleteMany({ where: { id: { in: createdProductIds } } });
      }
      if (createdStoreId) await prisma.store.deleteMany({ where: { id: createdStoreId } });
      if (createdCategoryId) {
        await prisma.category.deleteMany({ where: { id: createdCategoryId } });
      }
      await prisma.authSession.deleteMany({
        where: { subjectId: adminId, actorType: 'ADMIN' },
      });
      await prisma.admin.deleteMany({ where: { id: adminId } });

      if (hadOrderSettingsRow && previousOrderSettings) {
        await prisma.orderSettings.update({
          where: { id: 'default' },
          data: {
            dailyOrderLimit: previousOrderSettings.dailyOrderLimit,
            updatedByAdminId: previousOrderSettings.updatedByAdminId,
            updatedAt: previousOrderSettings.updatedAt,
          },
        });
      } else {
        await prisma.orderSettings.deleteMany({ where: { id: 'default' } });
      }
    }

    if (app) {
      await app.close();
    }
  });

  it('runs health, catalog filters/CRUD, order-day-limit scheduling, and identity status end-to-end', async () => {
    const http = request(app.getHttpServer());

    // 1. Health check
    const healthRes = await http.get('/api/v1/health').expect(200);
    expect(healthRes.body).toEqual({ status: 'ok', database: 'up' });

    // 2. Admin login
    const adminLoginRes = await http
      .post('/api/v1/admins/login')
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);
    const adminToken = adminLoginRes.body.tokens.accessToken as string;

    const storeRes = await http.post('/api/v1/admin/stores')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `Loja E2E ${runTag}` }).expect(201);
    createdStoreId = storeRes.body.id;

    // 3. Create Category, Products, and legacy ReadyGift
    const catRes = await http
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: `E2E Chocolates ${runTag}`, description: 'Categoria de teste' })
      .expect(201);
    createdCategoryId = catRes.body.id;

    const prod1Res = await http
      .post('/api/v1/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        storeId: createdStoreId,
        categoryId: createdCategoryId,
        name: `Caixa Pequena ${runTag}`,
        description: 'Chocolate artesanal 100g',
        priceAmount: 100000,
        isIndividuallySellable: true,
      })
      .expect(201);
    createdProductIds.push(prod1Res.body.id);

    const prod2Res = await http
      .post('/api/v1/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        storeId: createdStoreId,
        categoryId: createdCategoryId,
        name: `Caixa Grande ${runTag}`,
        description: 'Chocolate artesanal 500g',
        priceAmount: 300000,
        isIndividuallySellable: false,
      })
      .expect(201);
    createdProductIds.push(prod2Res.body.id);

    const giftRes = await http
      .post('/api/v1/admin/ready-gifts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Surpresa E2E ${runTag}`,
        description: 'Presente pronto E2E',
        priceAmount: 350000,
        coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/e2e.jpg',
        status: 'DRAFT',
        items: [{ productId: prod1Res.body.id, quantity: 1 }],
      })
      .expect(201);
    createdReadyGiftId = giftRes.body.id;

    // Draft should not appear on store
    await http.get(`/api/v1/ready-gifts/${createdReadyGiftId}`).expect(404);

    // Publish ReadyGift via PATCH
    await http
      .patch(`/api/v1/admin/ready-gifts/${createdReadyGiftId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PUBLISHED' })
      .expect(200);

    // Storefront filters
    const filteredProducts = await http
      .get('/api/v1/products')
      .query({
        storeId: createdStoreId,
        categoryId: createdCategoryId,
        isIndividuallySellable: 'true',
        minPrice: 50000,
        maxPrice: 200000,
        search: runTag,
        sortBy: 'price_asc',
      })
      .expect(200);
    expect(filteredProducts.body.items).toHaveLength(1);
    expect(filteredProducts.body.items[0].id).toBe(prod1Res.body.id);

    const storeGiftBySlug = await http
      .get(`/api/v1/ready-gifts/${giftRes.body.slug}`)
      .expect(200);
    expect(storeGiftBySlug.body.id).toBe(createdReadyGiftId);

    // 4. User register + change password + re-login
    const regRes = await http
      .post('/api/v1/users/register')
      .send({
        email: userEmail,
        password: initialUserPassword,
        fullName: 'Cliente E2E',
      })
      .expect(201);
    createdUserId = regRes.body.user.id;
    let userToken = regRes.body.tokens.accessToken as string;

    await http
      .post('/api/v1/users/me/change-password')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        currentPassword: initialUserPassword,
        newPassword: updatedUserPassword,
      })
      .expect(200);

    // Old token must be revoked
    await http
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(401);

    const reloginRes = await http
      .post('/api/v1/users/login')
      .send({ email: userEmail, password: updatedUserPassword })
      .expect(200);
    userToken = reloginRes.body.tokens.accessToken as string;

    // 5. Recipient & order-day-limit scheduling
    const recipientRes = await http
      .post('/api/v1/recipients')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        fullName: 'Ana Luanda',
        phone: '+244923000111',
        addressLine: 'Rua Direita, 10',
        municipality: 'Luanda',
        province: 'Luanda',
      })
      .expect(201);

    // Admin sets daily order limit to 1 for predictable testing
    await http
      .patch('/api/v1/admin/orders/day-limit')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dailyOrderLimit: 1 })
      .expect(200);

    const limitRes = await http
      .get('/api/v1/admin/orders/day-limit')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    expect(limitRes.body.dailyOrderLimit).toBe(1);

    const futureDate = new Date(Date.now() + 7 * 86_400_000)
      .toISOString()
      .slice(0, 10);

    // Add item & place 1st order
    await http
      .post('/api/v1/cart/items/ready-gift')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ readyGiftId: createdReadyGiftId, quantity: 1 })
      .expect(201);

    const order1Res = await http
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        recipientId: recipientRes.body.id,
        scheduledDeliveryDate: futureDate,
      })
      .expect(201);
    createdOrderIds.push(order1Res.body.id);
    expect(order1Res.body.scheduledDeliveryDate).toBe(futureDate);

    // Availability shows 0 remaining
    const availFull = await http
      .get('/api/v1/orders/availability')
      .query({ date: futureDate })
      .expect(200);
    expect(availFull.body.days[0]).toMatchObject({
      date: futureDate,
      bookedCount: 1,
      remainingSlots: 0,
      isAvailable: false,
    });

    // 2nd order on same day fails with 409 ORDER_DAY_LIMIT_REACHED
    await http
      .post('/api/v1/cart/items/ready-gift')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ readyGiftId: createdReadyGiftId, quantity: 1 })
      .expect(201);

    const conflictRes = await http
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        recipientId: recipientRes.body.id,
        scheduledDeliveryDate: futureDate,
      })
      .expect(409);
    expect(conflictRes.body.error).toBe('ORDER_DAY_LIMIT_REACHED');

    // Customer cancels 1st order -> frees slot
    const cancelRes = await http
      .post(`/api/v1/orders/${order1Res.body.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(cancelRes.body.status).toBe('CANCELLED');

    // Now 2nd order succeeds
    const order2Res = await http
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        recipientId: recipientRes.body.id,
        scheduledDeliveryDate: futureDate,
      })
      .expect(201);
    createdOrderIds.push(order2Res.body.id);

    // 6. Admin suspends user -> token immediately invalid
    await http
      .patch(`/api/v1/users/${createdUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED' })
      .expect(200);

    await http
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(401);
  });
});
