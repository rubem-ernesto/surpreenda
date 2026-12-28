import { Injectable } from '@nestjs/common';
import { FulfillmentStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { EntityNotFoundDomainException, ForbiddenDomainException, ValidationDomainException } from '../../shared/domain/exceptions/domain.exception';
import { PrismaService } from '../../shared/infrastructure/prisma/prisma.service';
import { CreateStoreDto, SupplierOfferDto, UpdateFulfillmentDto, UpdateStoreDto } from './dropshipping.dto';

@Injectable()
export class DropshippingService {
  constructor(private readonly prisma: PrismaService) {}

  async createStore(dto: CreateStoreDto, ownerUserId?: string, active = false) {
    if (ownerUserId && !await this.prisma.user.findUnique({ where: { id: ownerUserId }, select: { id: true } })) {
      throw new EntityNotFoundDomainException('User', ownerUserId);
    }
    return this.prisma.store.create({ data: { id: randomUUID(), name: dto.name.trim(),
      contact: dto.contact, ownerUserId, isActive: active } });
  }

  listStores() {
    return this.prisma.store.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { offers: true } } } });
  }

  async updateStore(id: string, dto: UpdateStoreDto) {
    if (dto.ownerUserId && !await this.prisma.user.findUnique({ where: { id: dto.ownerUserId }, select: { id: true } })) {
      throw new EntityNotFoundDomainException('User', dto.ownerUserId);
    }
    const supplier = await this.prisma.store.findUnique({ where: { id } });
    if (!supplier) throw new EntityNotFoundDomainException('Store', id);
    return this.prisma.store.update({ where: { id }, data: {
      ...dto, ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
    } });
  }

  async publicStores(page = 1, limit = 20) {
    return this.prisma.store.findMany({ where: { isActive: true }, select: { id: true, name: true },
      orderBy: { name: 'asc' }, skip: (page - 1) * limit, take: limit });
  }

  async publicStore(id: string) {
    const store = await this.prisma.store.findFirst({ where: { id, isActive: true }, select: { id: true, name: true } });
    if (!store) throw new EntityNotFoundDomainException('Store', id);
    return store;
  }

  myStores(ownerUserId: string) {
    return this.prisma.store.findMany({ where: { ownerUserId }, orderBy: { createdAt: 'desc' } });
  }

  async assertOwner(ownerUserId: string, id: string) {
    const store = await this.prisma.store.findUnique({ where: { id } });
    if (!store) throw new EntityNotFoundDomainException('Store', id);
    if (store.ownerUserId !== ownerUserId) throw new ForbiddenDomainException('This store belongs to another user.');
  }

  async assertProductStore(storeId: string, id: string) {
    const product = await this.prisma.product.findFirst({ where: { id, storeId }, select: { id: true } });
    if (!product) throw new EntityNotFoundDomainException('Store product', id);
  }

  storeProducts(storeId: string, page = 1, limit = 20) {
    return this.prisma.product.findMany({ where: { storeId }, include: { images: true },
      orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit });
  }

  async transferProduct(productId: string, storeId: string) {
    return this.prisma.$transaction(async (tx) => {
      const [product, store] = await Promise.all([
        tx.product.findUnique({ where: { id: productId } }),
        tx.store.findUnique({ where: { id: storeId } }),
      ]);
      if (!product) throw new EntityNotFoundDomainException('Product', productId);
      if (!store) throw new EntityNotFoundDomainException('Store', storeId);
      if (product.storeId === storeId) return product;
      const orders = await tx.orderItemComponent.count({ where: { sourceProductId: productId } });
      if (orders) throw new ValidationDomainException('Products with order history cannot be transferred.', 'PRODUCT_HAS_ORDERS');
      await tx.supplierOffer.deleteMany({ where: { productId } });
      return tx.product.update({ where: { id: productId }, data: { storeId } });
    }, { isolationLevel: 'Serializable' });
  }

  async setOffer(supplierId: string, productId: string, dto: SupplierOfferDto) {
    if (dto.shippingMinDays > dto.shippingMaxDays || !/^[A-Za-z]{3}$/.test(dto.currency)) {
      throw new ValidationDomainException('Invalid shipping range or currency.', 'INVALID_SUPPLIER_OFFER');
    }
    const [supplier, product] = await Promise.all([
      this.prisma.store.findUnique({ where: { id: supplierId } }),
      this.prisma.product.findUnique({ where: { id: productId } }),
    ]);
    if (!supplier) throw new EntityNotFoundDomainException('Store', supplierId);
    if (!product) throw new EntityNotFoundDomainException('Product', productId);
    if (product.storeId !== supplierId) throw new ValidationDomainException('Offer must belong to the product store.', 'STORE_MISMATCH');
    const data = { ...dto, currency: dto.currency.toUpperCase(), supplierSku: dto.supplierSku.trim(), supplierId };
    return this.prisma.supplierOffer.upsert({
      where: { productId }, create: { productId, ...data }, update: data,
    });
  }

  async getOffer(productId: string) {
    const offer = await this.prisma.supplierOffer.findUnique({ where: { productId }, include: { supplier: true } });
    if (!offer) throw new EntityNotFoundDomainException('SupplierOffer', productId);
    return offer;
  }

  async shippingEstimate(productId: string) {
    const offer = await this.prisma.supplierOffer.findUnique({
      where: { productId }, include: { supplier: true, product: true },
    });
    if (!offer || !offer.supplier.isActive || offer.product.status !== 'AVAILABLE' || !offer.product.isIndividuallySellable) {
      throw new EntityNotFoundDomainException('Product shipping estimate', productId);
    }
    return { handlingDays: offer.handlingDays, shippingMinDays: offer.shippingMinDays,
      shippingMaxDays: offer.shippingMaxDays };
  }

  async prepare(orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId }, include: {
        paymentRecord: true, items: { include: { components: { include: { fulfillment: true } } } },
      } });
      if (!order) throw new EntityNotFoundDomainException('Order', orderId);
      if (order.status !== 'CONFIRMED' || order.paymentRecord?.status !== 'CONFIRMED') {
        throw new ValidationDomainException('Confirm payment before preparing fulfillment.', 'ORDER_NOT_PAID');
      }
      const components = order.items.flatMap((item) => item.components.map((component) => ({
        component, quantity: component.quantity * item.quantity,
      })));
      const offers = await tx.supplierOffer.findMany({
        where: { productId: { in: components.map(({ component }) => component.sourceProductId) } },
        include: { supplier: true },
      });
      const byProduct = new Map(offers.map((offer) => [offer.productId, offer]));
      for (const { component } of components) {
        if (component.fulfillment) continue;
        const offer = byProduct.get(component.sourceProductId);
        if (!offer || !offer.supplier.isActive) {
          throw new ValidationDomainException('An active supplier offer is required for every product.', 'MISSING_SUPPLIER_OFFER');
        }
      }
      for (const { component, quantity } of components) {
        if (component.fulfillment) continue;
        const offer = byProduct.get(component.sourceProductId)!;
        await tx.supplierFulfillment.upsert({
          where: { componentId: component.id },
          create: { id: randomUUID(), componentId: component.id, supplierId: offer.supplierId,
            supplierSku: offer.supplierSku, unitCostAmount: offer.costAmount, currency: offer.currency, quantity },
          update: {},
        });
      }
      return tx.supplierFulfillment.findMany({
        where: { component: { orderItem: { orderId } } }, include: { supplier: true, component: true },
      });
    });
  }

  async assertFulfillmentStore(supplierId: string, id: string) {
    const record = await this.prisma.supplierFulfillment.findFirst({ where: { id, supplierId }, select: { id: true } });
    if (!record) throw new EntityNotFoundDomainException('Fulfillment', id);
  }

  listFulfillments(status?: FulfillmentStatus, supplierId?: string) {
    return this.prisma.supplierFulfillment.findMany({
      where: { ...(status ? { status } : {}), ...(supplierId ? { supplierId } : {}) }, orderBy: { createdAt: 'desc' },
      include: { supplier: true, component: { include: { orderItem: { include: { order: {
        select: { id: true, orderNumber: true, status: true, recipientFullName: true, recipientPhone: true,
          recipientAddressLine: true, recipientMunicipality: true, recipientProvince: true, recipientDeliveryNotes: true },
      } } } } } },
    });
  }

  async updateFulfillment(id: string, dto: UpdateFulfillmentDto) {
    const transitions: Record<FulfillmentStatus, FulfillmentStatus[]> = {
      PENDING: [FulfillmentStatus.SUBMITTED, FulfillmentStatus.CANCELLED],
      SUBMITTED: [FulfillmentStatus.SHIPPED, FulfillmentStatus.CANCELLED],
      SHIPPED: [FulfillmentStatus.DELIVERED],
      DELIVERED: [], CANCELLED: [],
    };
    const current = await this.prisma.supplierFulfillment.findUnique({
      where: { id }, include: { component: { include: { orderItem: { include: { order: true } } } } },
    });
    if (!current) throw new EntityNotFoundDomainException('SupplierFulfillment', id);
    if (current.component.orderItem.order.status === 'CANCELLED' && dto.status !== FulfillmentStatus.CANCELLED) {
      throw new ValidationDomainException('Order is cancelled.', 'ORDER_CANCELLED');
    }
    if (dto.status !== current.status && !transitions[current.status].includes(dto.status)) {
      throw new ValidationDomainException('Invalid fulfillment transition.', 'INVALID_FULFILLMENT_TRANSITION');
    }
    const result = await this.prisma.supplierFulfillment.updateMany({
      where: { id, status: current.status }, data: dto,
    });
    if (!result.count) throw new ValidationDomainException('Fulfillment changed; reload and retry.', 'FULFILLMENT_CHANGED');
    return this.prisma.supplierFulfillment.findUnique({ where: { id } });
  }

  async customerTracking(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, userId }, select: { id: true } });
    if (!order) throw new EntityNotFoundDomainException('Order', orderId);
    const records = await this.prisma.supplierFulfillment.findMany({
      where: { component: { orderItem: { orderId } } },
      select: { id: true, status: true, trackingCode: true, trackingUrl: true, quantity: true,
        component: { select: { productNameSnapshot: true } } },
    });
    return records;
  }
}
