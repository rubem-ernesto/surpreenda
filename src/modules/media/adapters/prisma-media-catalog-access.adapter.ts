import { Injectable } from '@nestjs/common';
import { Prisma, ReadyGiftStatus } from '@prisma/client';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';
import {
  MediaCatalogAccessPort,
  MediaProductStoreInfo,
  MediaStoreOwnerInfo,
  RemoveProductImageInput,
  SyncProductImageInput,
} from '../application/ports/media-catalog-access.port';

@Injectable()
export class PrismaMediaCatalogAccessAdapter implements MediaCatalogAccessPort {
  constructor(private readonly prisma: PrismaService) {}

  public async findProductWithStore(
    productId: string,
  ): Promise<MediaProductStoreInfo | null> {
    const product = await this.prisma.getClient().product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        storeId: true,
        store: {
          select: { ownerUserId: true },
        },
      },
    });

    if (!product) {
      return null;
    }

    return {
      productId: product.id,
      storeId: product.storeId,
      ownerUserId: product.store.ownerUserId,
    };
  }

  public async findStoreOwner(
    storeId: string,
  ): Promise<MediaStoreOwnerInfo | null> {
    const store = await this.prisma.getClient().store.findUnique({
      where: { id: storeId },
      select: { id: true, ownerUserId: true },
    });

    if (!store) {
      return null;
    }

    return {
      storeId: store.id,
      ownerUserId: store.ownerUserId,
    };
  }

  public async syncProductImage(input: SyncProductImageInput): Promise<void> {
    const client = this.prisma.getClient();
    const existing = await client.productImage.findFirst({
      where: {
        productId: input.productId,
        cloudinaryPublicId: input.storageKey,
      },
      select: { id: true },
    });

    if (existing) {
      await client.productImage.update({
        where: { id: existing.id },
        data: {
          url: input.url,
          altText: input.altText,
          sortOrder: input.sortOrder,
        },
      });
      return;
    }

    await client.productImage.create({
      data: {
        id: input.imageId,
        productId: input.productId,
        cloudinaryPublicId: input.storageKey,
        url: input.url,
        altText: input.altText,
        sortOrder: input.sortOrder,
        createdAt: input.now,
      },
    });
  }

  public async removeProductImage(
    input: RemoveProductImageInput,
  ): Promise<void> {
    const orConditions: Prisma.ProductImageWhereInput[] = [
      { cloudinaryPublicId: input.storageKey },
    ];
    if (input.assetUrl) {
      orConditions.push({ url: input.assetUrl });
    }

    await this.prisma.getClient().productImage.deleteMany({
      where: {
        productId: input.productId,
        OR: orConditions,
      },
    });
  }

  public async countActiveReadyGiftsReferencingMedia(params: {
    storageKey: string;
    assetUrl: string | null;
  }): Promise<number> {
    const orConditions: Prisma.ReadyGiftWhereInput[] = [
      { coverImagePublicId: params.storageKey },
    ];
    if (params.assetUrl) {
      orConditions.push({ coverImageUrl: params.assetUrl });
    }

    return this.prisma.getClient().readyGift.count({
      where: {
        status: { not: ReadyGiftStatus.ARCHIVED },
        OR: orConditions,
      },
    });
  }
}
