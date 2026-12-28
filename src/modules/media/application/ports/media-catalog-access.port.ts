export const MEDIA_CATALOG_ACCESS_PORT = Symbol('MEDIA_CATALOG_ACCESS_PORT');

export interface MediaProductStoreInfo {
  productId: string;
  storeId: string;
  ownerUserId: string | null;
  imageCount: number;
}

export interface MediaStoreOwnerInfo {
  storeId: string;
  ownerUserId: string | null;
}

export interface SyncProductImageInput {
  imageId: string;
  productId: string;
  storageKey: string;
  url: string;
  altText: string | null;
  sortOrder: number;
  now: Date;
}

export interface RemoveProductImageInput {
  productId: string;
  storageKey: string;
  assetUrl: string | null;
}

export interface MediaCatalogAccessPort {
  findProductWithStore(productId: string): Promise<MediaProductStoreInfo | null>;
  findStoreOwner(storeId: string): Promise<MediaStoreOwnerInfo | null>;
  syncProductImage(input: SyncProductImageInput): Promise<void>;
  assertCanRemoveProductImage(input: RemoveProductImageInput): Promise<void>;
  removeProductImage(input: RemoveProductImageInput): Promise<void>;
  countActiveReadyGiftsReferencingMedia(params: {
    storageKey: string;
    assetUrl: string | null;
  }): Promise<number>;
}
