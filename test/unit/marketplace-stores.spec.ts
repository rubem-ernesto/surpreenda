import { DropshippingService } from '../../src/modules/dropshipping/dropshipping.service';
import { EntityNotFoundDomainException, ForbiddenDomainException, ValidationDomainException } from '../../src/shared/domain/exceptions/domain.exception';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';

describe('Marketplace stores', () => {
  const makeService = () => {
    const prisma = {
      store: { create: jest.fn(async ({ data }) => data), findUnique: jest.fn() },
      user: { findUnique: jest.fn(async () => ({ id: 'user' })) },
      product: { findUnique: jest.fn() },
      supplierOffer: { upsert: jest.fn() },
    };
    return { prisma, service: new DropshippingService(prisma as unknown as PrismaService) };
  };

  it('creates an unclaimed active store for an admin and a pending store for a customer', async () => {
    const { service } = makeService();
    expect(await service.createStore({ name: 'Loja A' }, undefined, true))
      .toMatchObject({ name: 'Loja A', isActive: true, ownerUserId: undefined });
    expect(await service.createStore({ name: 'Loja B' }, 'user'))
      .toMatchObject({ ownerUserId: 'user', isActive: false });
  });

  it('requires ownership for store management', async () => {
    const { service, prisma } = makeService();
    prisma.store.findUnique.mockResolvedValueOnce({ ownerUserId: 'other' });
    await expect(service.assertOwner('user', 'store')).rejects.toThrow(ForbiddenDomainException);
    prisma.store.findUnique.mockResolvedValueOnce(null);
    await expect(service.assertOwner('user', 'missing')).rejects.toThrow(EntityNotFoundDomainException);
  });

  it('rejects offers from a different store', async () => {
    const { service, prisma } = makeService();
    prisma.store.findUnique.mockResolvedValueOnce({ id: 'store-a' });
    prisma.product.findUnique.mockResolvedValueOnce({ storeId: 'store-b' });
    await expect(service.setOffer('store-a', 'product', {
      supplierSku: 'SKU', costAmount: 100, currency: 'AOA',
      handlingDays: 1, shippingMinDays: 2, shippingMaxDays: 5,
    })).rejects.toThrow(ValidationDomainException);
    expect(prisma.supplierOffer.upsert).not.toHaveBeenCalled();
  });
});
